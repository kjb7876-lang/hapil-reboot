package kr.hapil.arcade;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(HapilAdsPlugin.class); // 원스토어판 광고(원애드맥스)
        super.onCreate(savedInstanceState);
    }
}
