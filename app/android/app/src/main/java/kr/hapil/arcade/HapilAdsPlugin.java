package kr.hapil.arcade;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.oneadmax.global.OAMError;
import com.oneadmax.global.OAMInterstitial;
import com.oneadmax.global.OAMRewardVideo;
import com.oneadmax.global.ONEAdMax;
import com.oneadmax.global.enums.OAMCloseEvent;
import com.oneadmax.global.listener.IOAMInterstitialEventListener;
import com.oneadmax.global.listener.IOAMRewardVideoEventListener;

import java.util.UUID;

/**
 * 원스토어판 광고(원애드맥스 ONE AdMax SDK). 2026-12-16 사용자: "결제끄고 원에드맥스 붙이는 작업해봐".
 * 게임(웹) 쪽은 src/store-v43.js 의 HapilStore 가 이 플러그인(HapilAds)을 부른다.
 *  - interstitial({placement}) → {shown, reason}: 결과 화면 전면광고. 간격은 store-v43.js CONFIG 가 정한다.
 *  - rewarded({placement})     → {shown, rewarded, reason}: 끝까지 본 경우만 rewarded=true(SDK onCompleted).
 *  - status()                  → {configured, ready, interstitialLoaded, rewardedLoaded}
 *  - banner({show})            → 배너는 쓰지 않는다(탄막 화면을 가리지 않게). 아무것도 안 한다.
 * 매체 키·플레이스먼트 ID는 빌드가 넣는다(app/build.gradle: 환경변수 HAPIL_ONEADMAX_* 또는 oneadmax.properties).
 * 비어 있으면 SDK를 켜지 않고 모든 호출이 {shown:false, reason:'not_configured'} 를 돌려준다 → 게임은 광고 없이 그대로 돈다.
 */
@CapacitorPlugin(name = "HapilAds")
public class HapilAdsPlugin extends Plugin {
    private static final String TAG = "HapilAds";
    private static final long RETRY_MIN_MS = 60_000L;      // 불러오기 실패 뒤 다시 시도: 1분부터
    private static final long RETRY_MAX_MS = 15 * 60_000L;  // 최대 15분 간격(SDK 문서: load() 를 너무 자주 부르면 차단될 수 있다)

    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean ready;
    private OAMInterstitial interstitial;
    private OAMRewardVideo rewardVideo;
    private boolean interstitialLoading, rewardLoading, rewardEarned;
    private long interstitialRetryMs = RETRY_MIN_MS, rewardRetryMs = RETRY_MIN_MS;
    private PluginCall pendingInterstitial, pendingReward;

    private static boolean blank(String s) { return s == null || s.trim().isEmpty(); }

    private boolean configured() { return !blank(BuildConfig.ONEADMAX_APP_KEY); }

    @Override
    public void load() {
        if (!configured()) { Log.i(TAG, "ONE AdMax app key is empty: ads are off in this build"); return; }
        main.post(this::initSdk);
    }

    /** 광고 사용자 ID: 설치마다 만든 무작위 값(개인정보 없음). SDK 문서는 보상형 광고 전에 넣으라고 한다. */
    private String installId(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences("hapil_ads", Context.MODE_PRIVATE);
        String id = p.getString("uid", null);
        if (blank(id)) { id = UUID.randomUUID().toString().replace("-", ""); p.edit().putString("uid", id).apply(); }
        return id;
    }

    private void initSdk() {
        Activity activity = getActivity();
        if (activity == null) return;
        try {
            ONEAdMax.setLogEnable(BuildConfig.DEBUG);
            ONEAdMax.setUserId(activity, installId(activity));
            if (ONEAdMax.isInit(activity)) onInitialized();
            else ONEAdMax.init(activity, () -> main.post(this::onInitialized));
        } catch (Throwable t) {
            Log.w(TAG, "ONE AdMax init failed", t);
        }
    }

    private void onInitialized() {
        Activity activity = getActivity();
        if (activity == null || ready) return;
        ready = true;
        if (!blank(BuildConfig.ONEADMAX_INTERSTITIAL_ID)) {
            interstitial = new OAMInterstitial(activity);
            interstitial.setPlacementId(BuildConfig.ONEADMAX_INTERSTITIAL_ID);
            interstitial.setEventListener(new IOAMInterstitialEventListener() {
                @Override public void onLoaded() { main.post(() -> { interstitialLoading = false; interstitialRetryMs = RETRY_MIN_MS; }); }
                @Override public void onLoadFailed(OAMError error) { main.post(() -> { interstitialLoading = false; Log.i(TAG, "interstitial load failed: " + error); retryInterstitial(); }); }
                @Override public void onOpened() {}
                @Override public void onOpenFailed(OAMError error) { main.post(() -> { finishInterstitial(false, "open_failed"); loadInterstitial(); }); }
                @Override public void onClosed(OAMCloseEvent event) { main.post(() -> { finishInterstitial(true, null); loadInterstitial(); }); }
                @Override public void onClicked() {}
            });
            loadInterstitial();
        }
        if (!blank(BuildConfig.ONEADMAX_REWARDED_ID)) {
            rewardVideo = new OAMRewardVideo(activity);
            rewardVideo.setPlacementId(BuildConfig.ONEADMAX_REWARDED_ID);
            rewardVideo.setEventListener(new IOAMRewardVideoEventListener() {
                @Override public void onLoaded() { main.post(() -> { rewardLoading = false; rewardRetryMs = RETRY_MIN_MS; }); }
                @Override public void onLoadFailed(OAMError error) { main.post(() -> { rewardLoading = false; Log.i(TAG, "reward load failed: " + error); retryReward(); }); }
                @Override public void onOpened() {}
                @Override public void onOpenFailed(OAMError error) { main.post(() -> { finishReward(false, "open_failed"); loadReward(); }); }
                @Override public void onClosed() { main.post(() -> { finishReward(true, rewardEarned ? null : "closed_early"); loadReward(); }); }
                @Override public void onCompleted(int adNetworkNo, boolean completed) { main.post(() -> { if (completed) rewardEarned = true; }); }
                @Override public void onClicked() {}
            });
            loadReward();
        }
    }

    private void loadInterstitial() {
        if (interstitial == null || interstitialLoading || interstitial.isLoaded()) return;
        interstitialLoading = true;
        try { interstitial.load(); } catch (Throwable t) { interstitialLoading = false; Log.w(TAG, "interstitial load threw", t); retryInterstitial(); }
    }

    private void loadReward() {
        if (rewardVideo == null || rewardLoading || rewardVideo.isLoaded()) return;
        rewardLoading = true;
        try { rewardVideo.load(); } catch (Throwable t) { rewardLoading = false; Log.w(TAG, "reward load threw", t); retryReward(); }
    }

    private void retryInterstitial() {
        long wait = interstitialRetryMs;
        interstitialRetryMs = Math.min(RETRY_MAX_MS, interstitialRetryMs * 2);
        main.postDelayed(this::loadInterstitial, wait);
    }

    private void retryReward() {
        long wait = rewardRetryMs;
        rewardRetryMs = Math.min(RETRY_MAX_MS, rewardRetryMs * 2);
        main.postDelayed(this::loadReward, wait);
    }

    private void finishInterstitial(boolean shown, String reason) {
        PluginCall call = pendingInterstitial;
        pendingInterstitial = null;
        if (call == null) return;
        JSObject r = new JSObject();
        r.put("shown", shown);
        if (reason != null) r.put("reason", reason);
        call.resolve(r);
    }

    private void finishReward(boolean shown, String reason) {
        PluginCall call = pendingReward;
        pendingReward = null;
        boolean earned = rewardEarned;
        rewardEarned = false;
        if (call == null) return;
        JSObject r = new JSObject();
        r.put("shown", shown);
        r.put("rewarded", shown && earned);
        if (reason != null) r.put("reason", reason);
        call.resolve(r);
    }

    private static void answer(PluginCall call, String key, String reason) {
        JSObject r = new JSObject();
        r.put(key, false);
        if (key.equals("rewarded")) r.put("shown", false);
        r.put("reason", reason);
        call.resolve(r);
    }

    @PluginMethod
    public void interstitial(PluginCall call) {
        main.post(() -> {
            if (!configured()) { answer(call, "shown", "not_configured"); return; }
            if (interstitial == null || !interstitial.isLoaded()) { answer(call, "shown", "not_loaded"); loadInterstitial(); return; }
            if (pendingInterstitial != null || pendingReward != null) { answer(call, "shown", "busy"); return; }
            pendingInterstitial = call;
            try {
                interstitial.setCurrentActivity(getActivity());
                interstitial.show();
            } catch (Throwable t) {
                Log.w(TAG, "interstitial show threw", t);
                finishInterstitial(false, "error");
            }
        });
    }

    @PluginMethod
    public void rewarded(PluginCall call) {
        main.post(() -> {
            if (!configured()) { answer(call, "rewarded", "not_configured"); return; }
            if (rewardVideo == null || !rewardVideo.isLoaded()) { answer(call, "rewarded", "not_loaded"); loadReward(); return; }
            if (pendingInterstitial != null || pendingReward != null) { answer(call, "rewarded", "busy"); return; }
            pendingReward = call;
            rewardEarned = false;
            try {
                rewardVideo.setCurrentActivity(getActivity());
                rewardVideo.show();
            } catch (Throwable t) {
                Log.w(TAG, "reward show threw", t);
                finishReward(false, "error");
            }
        });
    }

    @PluginMethod
    public void status(PluginCall call) {
        main.post(() -> {
            JSObject r = new JSObject();
            r.put("configured", configured());
            r.put("ready", ready);
            r.put("interstitialLoaded", interstitial != null && interstitial.isLoaded());
            r.put("rewardedLoaded", rewardVideo != null && rewardVideo.isLoaded());
            call.resolve(r);
        });
    }

    /** 배너는 쓰지 않는다(탄막 화면을 가리지 않게). 계약만 맞춘다. */
    @PluginMethod
    public void banner(PluginCall call) { call.resolve(); }

    @Override
    protected void handleOnPause() { if (rewardVideo != null) { try { rewardVideo.onPause(); } catch (Throwable ignored) {} } }

    @Override
    protected void handleOnResume() { if (rewardVideo != null) { try { rewardVideo.onResume(); } catch (Throwable ignored) {} } }

    @Override
    protected void handleOnDestroy() {
        main.removeCallbacksAndMessages(null);
        finishInterstitial(false, "destroyed");
        finishReward(false, "destroyed");
        try {
            if (interstitial != null) interstitial.destroy();
            if (rewardVideo != null) rewardVideo.destroy();
            if (ready) ONEAdMax.unInit();
        } catch (Throwable ignored) {}
        interstitial = null;
        rewardVideo = null;
        ready = false;
    }
}
