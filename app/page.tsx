"use client";

import { useState, useRef, useCallback } from "react";

interface Scores {
  recentUse: number;
  replaceable: number;
  spaceUse: number;
  emotionalValue: number;
  repurchaseCost: number;
}

interface Result {
  verdict: "버려" | "보류" | "보관";
  verdictReason: string;
  scores: Scores;
  detail: string;
  recommendation: string;
  sellPost: string | null;
}

const SCORE_LABELS: { key: keyof Scores; label: string; icon: string }[] = [
  { key: "recentUse",       label: "최근 사용",     icon: "⏱" },
  { key: "replaceable",     label: "대체 가능성",   icon: "🔄" },
  { key: "spaceUse",        label: "공간 차지",     icon: "📦" },
  { key: "emotionalValue",  label: "감정 가치",     icon: "💛" },
  { key: "repurchaseCost",  label: "재구매 비용",   icon: "💸" },
];

const VERDICT_CONFIG = {
  "버려":  { color: "#e53935", bg: "#fff5f5", border: "#ffcdd2", emoji: "🗑️", sub: "이건 이제 보내줄 시간이에요" },
  "보류":  { color: "#f59e0b", bg: "#fffbeb", border: "#fde68a", emoji: "🤔", sub: "조금 더 생각해봐요" },
  "보관":  { color: "#1DB4A8", bg: "#f0fdfc", border: "#99f6e4", emoji: "✅", sub: "아직 필요한 물건이에요" },
};

async function resizeImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 512;
      const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.src = url;
  });
}

export default function Page() {
  const [preview, setPreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [context, setContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const base64 = await resizeImage(file);
    setPreview(base64);
    setImageBase64(base64);
    setResult(null);
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const analyze = async () => {
    if (!imageBase64) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/verdict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, context }),
      });
      const data = await res.json();
      setResult(data);
    } catch {
      alert("오류가 발생했어요. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  const copyPost = () => {
    if (!result?.sellPost) return;
    navigator.clipboard.writeText(result.sellPost);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = () => {
    setPreview(null);
    setImageBase64(null);
    setContext("");
    setResult(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const cfg = result ? VERDICT_CONFIG[result.verdict] : null;

  return (
    <main style={{ minHeight: "100vh", padding: "24px 16px", display: "flex", flexDirection: "column", alignItems: "center" }}>

      {/* Header */}
      <div style={{ width: "100%", maxWidth: 420, marginBottom: 20, textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 20, padding: "6px 16px", marginBottom: 14 }}>
          <span style={{ fontSize: 16 }}>🪴</span>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: "rgba(255,255,255,0.7)", textTransform: "uppercase" }}>버릴까</span>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "#ffffff", marginBottom: 8, lineHeight: 1.3 }}>
          버릴까, 보관할까?
        </h1>
        <p style={{ fontSize: 14, color: "rgba(255,255,255,0.55)", lineHeight: 1.6 }}>
          사진 한 장이면 AI가 판단해줘요
        </p>
      </div>

      {/* Card */}
      <div className="card animate-in" style={{ width: "100%", maxWidth: 420 }}>
        <div className="card-header">
          <span className="tag">
            <span>📸</span>
            <span>물건 판단기</span>
          </span>
          <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 12, marginTop: 8, marginBottom: 0 }}>
            정리가 고민되는 물건 사진을 올려주세요
          </p>
        </div>

        <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Upload */}
          <div>
            <div className="label">물건 사진</div>
            <div
              className={`upload-area${dragOver ? " drag-over" : ""}`}
              onClick={() => !preview && fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              style={preview ? { padding: 0, border: "2px solid rgba(100,180,100,0.4)", overflow: "hidden", cursor: "default" } : {}}
            >
              {preview ? (
                <div style={{ position: "relative" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="preview" style={{ width: "100%", display: "block", maxHeight: 260, objectFit: "cover" }} />
                  <button
                    onClick={(e) => { e.stopPropagation(); reset(); }}
                    style={{ position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,0.55)", color: "white", border: "none", borderRadius: "50%", width: 28, height: 28, cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}
                  >✕</button>
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 36, marginBottom: 10 }}>📷</div>
                  <p style={{ color: "#4a7a4a", fontWeight: 700, fontSize: 14, marginBottom: 4 }}>사진을 올려주세요</p>
                  <p style={{ color: "#7a9a7a", fontSize: 12 }}>클릭하거나 드래그해서 업로드</p>
                </>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" onChange={onFileChange} style={{ display: "none" }} />
          </div>

          {/* Context */}
          <div>
            <div className="label">추가 정보 (선택)</div>
            <textarea
              rows={2}
              placeholder="예: 3년 된 블루투스 스피커, 가끔 사용함"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              style={{ marginBottom: 0 }}
            />
          </div>

          {/* Button */}
          <button
            className="btn-primary"
            onClick={analyze}
            disabled={!imageBase64 || loading}
          >
            {loading ? (
              <><span className="spinner" />판단 중...</>
            ) : "🔍 버릴지 판단해줘"}
          </button>

        </div>
      </div>

      {/* Result */}
      {result && cfg && (
        <div className="card animate-in" style={{ width: "100%", maxWidth: 420, marginTop: 16 }}>

          {/* Verdict banner */}
          <div style={{
            background: `linear-gradient(135deg, ${cfg.color}22, ${cfg.color}11)`,
            borderBottom: `3px solid ${cfg.color}`,
            padding: "20px 20px 16px",
            textAlign: "center",
          }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{cfg.emoji}</div>
            <div style={{ fontSize: 36, fontWeight: 900, color: cfg.color, marginBottom: 4 }}>
              {result.verdict}
            </div>
            <div style={{ fontSize: 13, color: "#555", fontWeight: 600 }}>{result.verdictReason}</div>
            <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>{cfg.sub}</div>
          </div>

          <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Scores */}
            <div>
              <div className="label">판단 기준 점수</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {SCORE_LABELS.map(({ key, label, icon }) => {
                  const score = result.scores[key];
                  return (
                    <div key={key} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 16, width: 20, textAlign: "center" }}>{icon}</span>
                      <span style={{ fontSize: 12, color: "#555", width: 72, flexShrink: 0 }}>{label}</span>
                      <div style={{ flex: 1, height: 8, background: "#e8f0e8", borderRadius: 4, overflow: "hidden" }}>
                        <div style={{
                          height: "100%",
                          width: `${(score / 5) * 100}%`,
                          background: score >= 4 ? cfg.color : score >= 3 ? "#f59e0b" : "#88bb88",
                          borderRadius: 4,
                          transition: "width 0.5s ease",
                        }} />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#555", width: 20, textAlign: "right" }}>{score}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detail */}
            <div style={{ background: "#f8fbf8", borderRadius: 12, padding: "14px 16px", border: "1px solid #d4e8d4" }}>
              <div className="label" style={{ marginBottom: 6 }}>AI 판단 이유</div>
              <p style={{ fontSize: 14, color: "#333", lineHeight: 1.7, margin: 0 }}>{result.detail}</p>
            </div>

            {/* Recommendation */}
            <div style={{ background: `${cfg.color}10`, borderRadius: 12, padding: "14px 16px", border: `1px solid ${cfg.color}30` }}>
              <div className="label" style={{ marginBottom: 6 }}>추천 행동</div>
              <p style={{ fontSize: 14, color: "#333", lineHeight: 1.6, margin: 0, fontWeight: 600 }}>{result.recommendation}</p>
            </div>

            {/* Sell post */}
            {result.sellPost && (
              <div>
                <div className="label" style={{ marginBottom: 8 }}>중고거래 올릴 문구</div>
                <div style={{ background: "#f4f7f4", border: "1.5px solid #c8dcc8", borderRadius: 12, padding: "14px 16px", marginBottom: 10 }}>
                  <p style={{ fontSize: 13, color: "#444", lineHeight: 1.8, margin: 0, whiteSpace: "pre-wrap" }}>{result.sellPost}</p>
                </div>
                <button className={`btn-copy${copied ? " copied" : ""}`} onClick={copyPost}>
                  {copied ? "✓ 복사됨" : "📋 문구 복사하기"}
                </button>
              </div>
            )}

            {/* Reset */}
            <button className="btn-ghost" onClick={reset} style={{
              background: "rgba(45,74,30,0.06)",
              border: "1px solid rgba(45,74,30,0.2)",
              color: "#2d4a1e",
            }}>
              다른 물건 판단하기
            </button>

          </div>
        </div>
      )}

      {/* Footer */}
      <p style={{ marginTop: 24, fontSize: 11, color: "rgba(255,255,255,0.3)", textAlign: "center" }}>
        AI 판단은 참고용이에요 • 최종 결정은 당신이 해요
      </p>
    </main>
  );
}
