package com.nms.messenger;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Фоновое подключение Н-Мс: держит long-poll запрос к серверу и показывает
 * уведомления о новых сообщениях, когда приложение свёрнуто или закрыто.
 */
public class NmsPushService extends Service {
    static final String CH_SERVICE = "nms_service";
    static final String CH_MESSAGES = "nms_messages_v1";
    static final int ONGOING_ID = 1;
    static volatile boolean appVisible = false;

    private volatile boolean running = false;
    private Thread worker;
    private final Map<Long, List<String>> lines = new HashMap<>();

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences("nms_push", Context.MODE_PRIVATE);
    }

    static void start(Context ctx) {
        Intent i = new Intent(ctx, NmsPushService.class);
        try { ContextCompat.startForegroundService(ctx, i); } catch (Exception ignored) { }
    }

    static void clearMessageNotifications(Context ctx) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        try {
            for (StatusBarNotification n : nm.getActiveNotifications()) {
                if (n.getId() != ONGOING_ID) nm.cancel(n.getId());
            }
        } catch (Exception ignored) { }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createChannels();
        Notification ongoing = new NotificationCompat.Builder(this, CH_SERVICE)
                .setSmallIcon(R.drawable.ic_stat_nms)
                .setContentTitle("Н-Мс на связи")
                .setContentText("Сообщения придут, даже если приложение закрыто")
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setOngoing(true)
                .setShowWhen(false)
                .setContentIntent(openIntent(0))
                .build();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(ONGOING_ID, ongoing, ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING);
        } else {
            startForeground(ONGOING_ID, ongoing);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (!prefs(this).getBoolean("enabled", false)) { stopSelf(); return START_NOT_STICKY; }
        if (worker == null || !worker.isAlive()) {
            running = true;
            worker = new Thread(this::loop, "nms-push");
            worker.start();
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false;
        if (worker != null) worker.interrupt();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    private void loop() {
        int backoff = 3;
        while (running) {
            SharedPreferences p = prefs(this);
            String server = p.getString("server", "");
            String token = p.getString("token", "");
            if (!p.getBoolean("enabled", false) || server.isEmpty() || token.isEmpty()) { stopSelf(); return; }
            long last = p.getLong("last", -1);
            HttpURLConnection c = null;
            try {
                URL url = new URL(server.replaceAll("/+$", "") + "/api/notifications/poll?after=" + last + "&wait=" + (last < 0 ? 0 : 25));
                c = (HttpURLConnection) url.openConnection();
                c.setConnectTimeout(20000);
                c.setReadTimeout(60000);
                c.setRequestProperty("Authorization", "Bearer " + token);
                int code = c.getResponseCode();
                if (code == 401) {
                    p.edit().putBoolean("enabled", false).remove("token").apply();
                    stopSelf();
                    return;
                }
                if (code != 200) throw new Exception("HTTP " + code);
                StringBuilder sb = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                    String line;
                    while ((line = r.readLine()) != null) sb.append(line);
                }
                JSONObject res = new JSONObject(sb.toString());
                JSONArray msgs = res.optJSONArray("messages");
                if (msgs != null && !appVisible) {
                    for (int i = 0; i < msgs.length(); i++) show(msgs.getJSONObject(i));
                }
                long newLast = res.optLong("last", last);
                if (newLast > last) p.edit().putLong("last", newLast).apply();
                backoff = 3;
            } catch (Exception e) {
                if (!running) return;
                // сервер просыпается или нет сети — ждём и пробуем снова
                try { Thread.sleep(backoff * 1000L); } catch (InterruptedException ie) { return; }
                backoff = Math.min(backoff * 2, 60);
            } finally {
                if (c != null) c.disconnect();
            }
        }
    }

    private void show(JSONObject m) {
        long chatId = m.optLong("chatId");
        String title = m.optString("title", "Н-Мс");
        String body = m.optString("body", "Новое сообщение");
        List<String> list = lines.get(chatId);
        if (list == null) { list = new ArrayList<>(); lines.put(chatId, list); }
        list.add(body);
        while (list.size() > 6) list.remove(0);

        NotificationCompat.InboxStyle style = new NotificationCompat.InboxStyle();
        for (String l : list) style.addLine(l);
        if (list.size() > 1) style.setSummaryText(list.size() + " новых");

        Notification n = new NotificationCompat.Builder(this, CH_MESSAGES)
                .setSmallIcon(R.drawable.ic_stat_nms)
                .setColor(0xFFD2382B)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(list.size() > 1 ? style : new NotificationCompat.BigTextStyle().bigText(body))
                .setNumber(list.size())
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(openIntent(chatId))
                .build();
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            try { nm.notify((int) (1000 + chatId), n); } catch (SecurityException ignored) { }
        }
    }

    private PendingIntent openIntent(long chatId) {
        Intent i = new Intent(this, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (chatId > 0) i.putExtra("nmsChatId", chatId);
        return PendingIntent.getActivity(this, (int) chatId, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void createChannels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel service = new NotificationChannel(CH_SERVICE, "Фоновое подключение", NotificationManager.IMPORTANCE_MIN);
        service.setDescription("Держит связь с сервером, чтобы сообщения приходили сразу");
        service.setShowBadge(false);
        nm.createNotificationChannel(service);

        NotificationChannel msgs = new NotificationChannel(CH_MESSAGES, "Сообщения", NotificationManager.IMPORTANCE_HIGH);
        msgs.setDescription("Новые сообщения в Н-Мс");
        msgs.enableVibration(true);
        msgs.setVibrationPattern(new long[]{0, 180, 90, 180});
        msgs.enableLights(true);
        msgs.setLightColor(0xFFD2382B);
        Uri sound = Uri.parse("android.resource://" + getPackageName() + "/" + R.raw.nms_notify);
        msgs.setSound(sound, new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_COMMUNICATION_INSTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        nm.createNotificationChannel(msgs);
    }
}
