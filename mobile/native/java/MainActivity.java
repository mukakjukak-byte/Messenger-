package com.nms.messenger;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NmsPushPlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onResume() {
        super.onResume();
        NmsPushService.appVisible = true;
        NmsPushService.clearMessageNotifications(this);
    }

    @Override
    public void onPause() {
        super.onPause();
        NmsPushService.appVisible = false;
    }
}
