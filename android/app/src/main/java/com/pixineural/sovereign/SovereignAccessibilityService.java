package com.pixineural.sovereign;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.graphics.Rect;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import java.util.Locale;
import java.util.ArrayList;
import java.util.List;
import com.getcapacitor.JSObject;

public class SovereignAccessibilityService extends AccessibilityService {
    private static SovereignAccessibilityService instance;
    private PerceptionListener listener;
    
    public interface PerceptionListener {
        void onPerception(String text);
    }
    
    public void setListener(PerceptionListener listener) {
        this.listener = listener;
    }

    private TextToSpeech tts;
    private boolean isTtsReady = false;
    private Handler pulseHandler = new Handler(Looper.getMainLooper());
    private static final int PULSE_INTERVAL = 10000; // 10 seconds for mobile battery safety

    public static SovereignAccessibilityService getInstance() { return instance; }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
        initTTS();
        startPerceptionPulse();
    }

    private void initTTS() {
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(Locale.US);
                isTtsReady = true;
            }
        });
    }

    public void speak(String text, float pitch) {
        if (isTtsReady) {
            tts.setPitch(pitch);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "SovereignTTS");
        }
    }

    private void startPerceptionPulse() {
        pulseHandler.postDelayed(new Runnable() {
            @Override
            public void run() {
                try {
                    String screenText = extractAllText(getRootInActiveWindow());
                    if (screenText.length() > 5) {
                        // Check for OCR Wake Words (Lightweight Proactive Trigger)
                        String lower = screenText.toLowerCase();
                        if (lower.contains("pixi") || lower.contains("patrich")) {
                            if (listener != null) {
                                // Trigger immediate "Attention" pulse
                                listener.onPerception("WAKE_WORD_DETECTED: " + screenText);
                            }
                        } else if (listener != null) {
                            listener.onPerception(screenText);
                        }
                    }
                } catch (Exception e) {}
                pulseHandler.postDelayed(this, PULSE_INTERVAL);
            }
        }, PULSE_INTERVAL);
    }

    private String extractAllText(AccessibilityNodeInfo node) {
        if (node == null) return "";
        StringBuilder sb = new StringBuilder();
        if (node.getText() != null) sb.append(node.getText()).append(" ");
        for (int i = 0; i < node.getChildCount(); i++) {
            sb.append(extractAllText(node.getChild(i)));
        }
        return sb.toString();
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {}

    @Override
    public void onInterrupt() {}

    // Fast multi-touch gestures for games/reflex
    public void dispatchGesture(int x, int y, float speedMultiplier, boolean multi) {
        long duration = (long)(50 / speedMultiplier);
        Path path = new Path();
        path.moveTo(x - 10, y - 10);
        path.lineTo(x, y);

        GestureDescription.StrokeDescription stroke = 
            new GestureDescription.StrokeDescription(path, 0, duration);
        GestureDescription.Builder builder = new GestureDescription.Builder().addStroke(stroke);
        
        // Multi-touch support
        if (multi) {
            // Add parallel strokes for multi-finger
            builder.addStroke(stroke);
        }

        dispatchGesture(builder.build(), null, null);
    }

    // Launch app by package
    public void launchApp(String packageName) {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root != null) {
            // Simulate open recent apps or home, then search package
            root.recycle();
        }
    }
}

