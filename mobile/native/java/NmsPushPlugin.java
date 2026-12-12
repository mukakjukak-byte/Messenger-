package com.nms.messenger;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import java.util.ArrayList;
import java.util.Locale;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Мост между JS и фоновым сервисом уведомлений
@CapacitorPlugin(name = "NmsPush")
public class NmsPushPlugin extends Plugin {

    @PluginMethod
    public void start(PluginCall call) {
        String server = call.getString("server", "");
        String token = call.getString("token", "");
        if (server.isEmpty() || token.isEmpty()) { call.reject("server и token обязательны"); return; }
        Context ctx = getContext();
        SharedPreferences p = NmsPushService.prefs(ctx);
        boolean sameUser = token.equals(p.getString("token", ""));
        SharedPreferences.Editor e = p.edit().putString("server", server).putString("token", token).putBoolean("enabled", true);
        if (!sameUser) e.putLong("last", -1);
        e.apply();
        NmsPushService.start(ctx);
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context ctx = getContext();
        NmsPushService.prefs(ctx).edit().putBoolean("enabled", false).remove("token").putLong("last", -1).apply();
        ctx.stopService(new Intent(ctx, NmsPushService.class));
        call.resolve();
    }

    @PluginMethod
    public void batteryStatus(PluginCall call) {
        JSObject r = new JSObject();
        boolean ignoring = true;
        if (Build.VERSION.SDK_INT >= 23) {
            PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
            ignoring = pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
        }
        r.put("ignoring", ignoring);
        call.resolve(r);
    }

    @PluginMethod
    public void requestBattery(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 23) {
                Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                i.setData(Uri.parse("package:" + getContext().getPackageName()));
                getActivity().startActivity(i);
            }
            call.resolve();
        } catch (Exception ex) {
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
                call.resolve();
            } catch (Exception ex2) { call.reject(ex2.getMessage()); }
        }
    }

    // Чат, из уведомления которого открыли приложение
    @PluginMethod
    public void launchChat(PluginCall call) {
        JSObject r = new JSObject();
        Intent i = getActivity().getIntent();
        long id = i != null ? i.getLongExtra("nmsChatId", 0) : 0;
        if (i != null) i.removeExtra("nmsChatId");
        r.put("chatId", id);
        call.resolve(r);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        long id = intent.getLongExtra("nmsChatId", 0);
        if (id > 0) {
            intent.removeExtra("nmsChatId");
            JSObject d = new JSObject();
            d.put("chatId", id);
            notifyListeners("open", d, true);
        }
    }

    // ─────────── Открыть ссылку во внешнем приложении (скачать обновление) ───────────
    @PluginMethod
    public void openUrl(PluginCall call) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url", "")));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception ex) { call.reject(ex.getMessage()); }
    }

    // ─────────── Озвучка ответов Санька (встроенный синтезатор речи Android) ───────────
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String pendingText = null;
    private PluginCall speakCall = null;

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text.isEmpty()) { call.resolve(); return; }
        if (text.length() > 3900) text = text.substring(0, 3900);
        finishSpeak();
        speakCall = call;
        if (tts == null) {
            pendingText = text;
            tts = new TextToSpeech(getContext(), status -> {
                if (status == TextToSpeech.SUCCESS && tts != null) {
                    ttsReady = true;
                    tts.setLanguage(new Locale("ru", "RU"));
                    tts.setPitch(0.9f);
                    tts.setSpeechRate(1.05f);
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override public void onStart(String id) {}
                        @Override public void onDone(String id) { finishSpeak(); }
                        @Override public void onError(String id) { finishSpeak(); }
                    });
                    if (pendingText != null) { say(pendingText); pendingText = null; }
                } else {
                    PluginCall c = speakCall; speakCall = null; tts = null;
                    if (c != null) c.reject("Синтез речи недоступен");
                }
            });
            return;
        }
        if (!ttsReady) { pendingText = text; return; }
        say(text);
    }
    private void say(String t) { tts.speak(t, TextToSpeech.QUEUE_FLUSH, null, "nms" + System.currentTimeMillis()); }
    private void finishSpeak() { PluginCall c = speakCall; speakCall = null; if (c != null) c.resolve(); }

    @PluginMethod
    public void stopSpeak(PluginCall call) {
        if (tts != null) tts.stop();
        finishSpeak();
        call.resolve();
    }

    // ─────────── Голосовой ввод (встроенное распознавание речи Android) ───────────
    private SpeechRecognizer sr;
    private PluginCall listenCall;

    @PluginMethod
    public void listen(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(getActivity(), new String[]{ Manifest.permission.RECORD_AUDIO }, 4711);
            call.reject("Разрешите доступ к микрофону и нажмите ещё раз");
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("На телефоне нет распознавания речи (нужно приложение Google)");
            return;
        }
        final String lang = call.getString("lang", "ru-RU");
        getActivity().runOnUiThread(() -> {
            if (listenCall != null) { JSObject d = new JSObject(); d.put("text", ""); listenCall.resolve(d); }
            listenCall = call;
            if (sr != null) sr.destroy();
            sr = SpeechRecognizer.createSpeechRecognizer(getContext());
            sr.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle b) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float v) {}
                @Override public void onBufferReceived(byte[] b) {}
                @Override public void onEndOfSpeech() {}
                @Override public void onEvent(int t, Bundle b) {}
                @Override public void onPartialResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (r != null && !r.isEmpty()) { JSObject d = new JSObject(); d.put("text", r.get(0)); notifyListeners("partial", d); }
                }
                @Override public void onResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    JSObject d = new JSObject();
                    d.put("text", r != null && !r.isEmpty() ? r.get(0) : "");
                    PluginCall c = listenCall; listenCall = null;
                    if (c != null) c.resolve(d);
                }
                @Override public void onError(int e) {
                    PluginCall c = listenCall; listenCall = null;
                    if (c == null) return;
                    if (e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT || e == SpeechRecognizer.ERROR_CLIENT) {
                        JSObject d = new JSObject(); d.put("text", ""); c.resolve(d);
                    } else c.reject("Не получилось распознать речь (код " + e + ")");
                }
            });
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
            i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            sr.startListening(i);
        });
    }

    @PluginMethod
    public void stopListen(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (sr != null) sr.cancel();
            PluginCall c = listenCall; listenCall = null;
            if (c != null) { JSObject d = new JSObject(); d.put("text", ""); c.resolve(d); }
        });
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) { tts.shutdown(); tts = null; }
        if (sr != null) { sr.destroy(); sr = null; }
        super.handleOnDestroy();
    }
}
