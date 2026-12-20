package kr.hapil.arcade;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;

public class MainActivity extends BridgeActivity {
    @Override
    @SuppressWarnings("unchecked")
    public void onCreate(Bundle savedInstanceState) {
        // 원스토어판 광고(원애드맥스). 광고 없는 빌드에는 HapilAdsPlugin 클래스와 광고 SDK 가 아예 없다(app/build.gradle adsEnabled).
        if (BuildConfig.ADS_ENABLED) {
            try {
                registerPlugin((Class<? extends Plugin>) Class.forName("kr.hapil.arcade.HapilAdsPlugin"));
            } catch (ClassNotFoundException ignored) {
            }
        }
        super.onCreate(savedInstanceState);
    }
}
