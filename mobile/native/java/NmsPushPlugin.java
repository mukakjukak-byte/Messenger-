package com.nms.messenger;

import android.content.Context;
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
}
