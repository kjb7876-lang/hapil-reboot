package kr.hapil.arcade;

import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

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
        registerPlugin(HapilFilesPlugin.class); // 세이브 파일 내보내기
        super.onCreate(savedInstanceState);
        // 편대 자동 회피나 이야기 읽기처럼 한동안 손을 떼도 화면이 꺼지지 않게 한다(앱이 앞에 있을 때만 듣는다).
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    // 전체 화면: 상태 표시줄과 아래 이동 막대를 숨긴다. 가장자리를 쓸면 잠깐 나왔다 사라진다.
    // 알림창·다른 앱에서 돌아오면 막대가 다시 나와 있을 수 있어 초점을 얻을 때마다 숨긴다.
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) return;
        Window window = getWindow();
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }
}
