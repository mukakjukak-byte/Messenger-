package com.nms.messenger;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

// После перезагрузки телефона или обновления приложения снова включаем уведомления
public class NmsBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        try {
            if (NmsPushService.prefs(ctx).getBoolean("enabled", false)) NmsPushService.start(ctx);
        } catch (Exception ignored) { }
    }
}
