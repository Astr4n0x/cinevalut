import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { Colors } from "@/lib/theme";

interface EmbedPlayerProps {
  embedUrl: string;
  blockRedirects: boolean;
  onToggleBlockRedirects: () => void;
}

const SANDBOX_BASE_URL = "https://cinevalut-ashy.vercel.app";

const OVERLAY_PASSTHROUGH_JS = `
(function() {
  function isTransparentOverlay(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName.toUpperCase();
    if (tag === 'VIDEO' || tag === 'BUTTON' || tag === 'INPUT' || tag === 'SVG' || tag === 'PATH' || tag === 'CANVAS') {
      return false;
    }
    var role = el.getAttribute && el.getAttribute('role');
    if (role === 'button' || role === 'slider') return false;

    var rect = el.getBoundingClientRect();
    var vw = window.innerWidth || 1;
    var vh = window.innerHeight || 1;
    var coversViewport = rect.width >= vw * 0.65 && rect.height >= vh * 0.65;
    if (!coversViewport) return false;

    if (tag === 'A' && (el.getAttribute('target') || '').toLowerCase() === '_blank') {
      return true;
    }

    if (el.children && el.children.length === 0) {
      var style = window.getComputedStyle(el);
      var bg = style.backgroundColor || '';
      var isTransparent = bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)' || style.opacity === '0';
      var isPositioned = style.position === 'fixed' || style.position === 'absolute';
      if (isTransparent && isPositioned && style.backgroundImage === 'none') {
        return true;
      }
    }
    return false;
  }

  function passThroughOverlay(e) {
    var el = e.target;
    if (isTransparentOverlay(el)) {
      el.style.pointerEvents = 'none';
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    }
  }

  document.addEventListener('touchstart', passThroughOverlay, true);
  document.addEventListener('pointerdown', passThroughOverlay, true);
})();
true;
`;

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildSandboxedHtml(embedUrl: string): string {
  const safeUrl = escapeHtmlAttr(embedUrl);
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #000;
      overflow: hidden;
    }
    iframe {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
      background: #000;
    }
  </style>
</head>
<body>
  <iframe
    src="${safeUrl}"
    sandbox="allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock"
    allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *; accelerometer *; gyroscope *"
    allowfullscreen
    referrerpolicy="origin"
  ></iframe>
</body>
</html>`;
}

export function EmbedPlayer({
  embedUrl,
  blockRedirects,
  onToggleBlockRedirects,
}: EmbedPlayerProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);

  const sandboxHtml = useMemo(() => buildSandboxedHtml(embedUrl), [embedUrl]);

  return (
    <View>
      <View style={styles.playerBox}>
        <WebView
          key={`${embedUrl}-${reloadKey}-${blockRedirects ? "sandbox" : "open"}`}
          source={
            blockRedirects
              ? { html: sandboxHtml, baseUrl: SANDBOX_BASE_URL }
              : { uri: embedUrl }
          }
          originWhitelist={["*"]}
          style={styles.webview}
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          domStorageEnabled
          setSupportMultipleWindows={!blockRedirects}
          javaScriptCanOpenWindowsAutomatically={!blockRedirects}
          injectedJavaScriptBeforeContentLoadedForMainFrameOnly={false}
          injectedJavaScriptForMainFrameOnly={false}
          injectedJavaScriptBeforeContentLoaded={
            blockRedirects ? OVERLAY_PASSTHROUGH_JS : undefined
          }
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onShouldStartLoadWithRequest={(req) => {
            if (!blockRedirects) return true;
            if (
              req.url.startsWith(SANDBOX_BASE_URL) ||
              req.url.startsWith("about:") ||
              req.url.startsWith("blob:")
            ) {
              return true;
            }
            try {
              const parsed = new URL(req.url);
              if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
                return false;
              }
              // Top frame must stay on the sandbox wrapper; only the sandboxed iframe loads streams
              if (req.isTopFrame) {
                return false;
              }
              return true;
            } catch {
              return false;
            }
          }}
        />
        {loading && (
          <View style={styles.loadingOverlay} pointerEvents="none">
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading stream...</Text>
          </View>
        )}
      </View>

      <View style={styles.toolbar}>
        <Pressable
          onPress={onToggleBlockRedirects}
          style={[styles.toolBtn, blockRedirects && styles.toolBtnActive]}
        >
          <Ionicons
            name={blockRedirects ? "shield-checkmark" : "shield-outline"}
            size={15}
            color={blockRedirects ? Colors.success : Colors.muted}
          />
          <Text style={[styles.toolText, blockRedirects && { color: Colors.success }]}>
            {blockRedirects ? "Ad-Shield On" : "Ad-Shield Off"}
          </Text>
        </Pressable>

        <Pressable onPress={() => setReloadKey((k) => k + 1)} style={styles.toolBtn}>
          <Ionicons name="refresh" size={15} color={Colors.textSecondary} />
          <Text style={styles.toolText}>Reload</Text>
        </Pressable>
      </View>

      <View style={styles.hintBar}>
        <Ionicons name="information-circle-outline" size={14} color={Colors.muted} />
        <Text style={styles.hintText}>
          Ad-Shield blocks popup ads & redirects across all servers. Multiple clicks may be needed to
          interact with the player. If a stream won't start or asks for verification, tap Ad-Shield
          Off temporarily, start playback, then turn it back On.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  playerBox: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000",
    position: "relative",
  },
  webview: {
    flex: 1,
    backgroundColor: "#000",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(12,13,20,0.75)",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  toolBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toolBtnActive: {
    borderColor: "rgba(34, 197, 94, 0.35)",
  },
  toolText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  hintBar: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "rgba(21, 23, 34, 0.7)",
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  hintText: {
    flex: 1,
    color: Colors.muted,
    fontSize: 11,
    lineHeight: 16,
  },
});
