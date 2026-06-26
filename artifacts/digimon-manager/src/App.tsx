import { useState, useEffect, useCallback } from "react";
import { getToken, setToken, login, fetchDigimons, updateDigimon, fileToBase64, DigimonEntry, RARITY_COLORS } from "./api";

function LoginPage({ onLogin }: { onLogin: (token: string, user: any) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await login(username, password);
      setToken(res.token);
      onLogin(res.token, res.user);
    } catch (err: any) {
      setError(err.message || "Credenciais inválidas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "hsl(224 71% 4%)" }}>
      <div style={{ background: "hsl(224 71% 8%)", border: "1px solid hsl(216 34% 17%)", borderRadius: 16, padding: 40, width: 360, boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🦎</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "hsl(210 100% 75%)" }}>Gerenciador de Digimons</h1>
          <p style={{ fontSize: 13, color: "hsl(215 16% 57%)", marginTop: 6 }}>Faça login com sua conta admin</p>
        </div>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ fontSize: 12, color: "hsl(215 16% 57%)", marginBottom: 6, display: "block" }}>Usuário</label>
            <input value={username} onChange={e => setUsername(e.target.value)} placeholder="dede336" required autoFocus />
          </div>
          <div>
            <label style={{ fontSize: 12, color: "hsl(215 16% 57%)", marginBottom: 6, display: "block" }}>Senha</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          {error && (
            <div style={{ background: "hsl(0 63% 10%)", border: "1px solid hsl(0 63% 31%)", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#fc8181" }}>
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            style={{ background: "hsl(210 100% 60%)", color: "#000", border: "none", borderRadius: 8, padding: "12px 0", fontWeight: 600, fontSize: 14, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, marginTop: 4 }}
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

function DigimonCard({ digi, onSave }: { digi: DigimonEntry; onSave: (id: number, payload: any) => Promise<void> }) {
  const [description, setDescription] = useState(digi.description || "");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const rarityColor = RARITY_COLORS[digi.rarity] || "#a0aec0";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    const url = URL.createObjectURL(file);
    setImagePreview(url);
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const payload: any = { description };
      if (pendingFile) {
        const base64 = await fileToBase64(pendingFile);
        payload.imageBase64 = base64;
        payload.imageMimeType = pendingFile.type;
        payload.isActive = true;
      }
      await onSave(digi.id, payload);
      setSaved(true);
      setPendingFile(null);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const hasPendingChanges = pendingFile || description !== (digi.description || "");

  return (
    <div style={{
      background: "hsl(224 71% 8%)",
      border: `1px solid hsl(216 34% 17%)`,
      borderRadius: 14,
      padding: 20,
      display: "flex",
      flexDirection: "column",
      gap: 14,
      transition: "border-color 0.2s",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 10,
            background: "hsl(223 47% 11%)",
            border: "2px dashed hsl(216 34% 25%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            flexShrink: 0,
            cursor: "pointer",
            position: "relative",
          }}
          onClick={() => document.getElementById(`file-${digi.id}`)?.click()}
          title="Clique para escolher imagem"
        >
          {imagePreview ? (
            <img src={imagePreview} alt={digi.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          ) : (
            <span style={{ fontSize: 28 }}>📷</span>
          )}
          <input id={`file-${digi.id}`} type="file" accept="image/*" onChange={handleFileChange} style={{ display: "none" }} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontWeight: 700, fontSize: 15, color: "hsl(213 31% 91%)" }}>{digi.name}</span>
            <span style={{
              fontSize: 10,
              fontWeight: 700,
              padding: "2px 7px",
              borderRadius: 20,
              background: `${rarityColor}22`,
              color: rarityColor,
              border: `1px solid ${rarityColor}44`,
              letterSpacing: "0.05em",
            }}>{digi.rarity}</span>
          </div>
          <div style={{ fontSize: 12, color: "hsl(215 16% 57%)", marginTop: 4, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span>Fase: <b style={{ color: "hsl(213 31% 75%)" }}>{digi.phase}</b></span>
            {digi.attribute && <span>Atributo: <b style={{ color: "hsl(213 31% 75%)" }}>{digi.attribute}</b></span>}
            {digi.type && <span>Tipo: <b style={{ color: "hsl(213 31% 75%)" }}>{digi.type}</b></span>}
          </div>
          <div style={{ fontSize: 11, marginTop: 5, color: pendingFile ? "#68d391" : "hsl(215 16% 45%)" }}>
            {pendingFile ? `📎 ${pendingFile.name}` : "Sem imagem — clique na câmera para adicionar"}
          </div>
        </div>
      </div>

      <div>
        <label style={{ fontSize: 11, color: "hsl(215 16% 57%)", marginBottom: 5, display: "block" }}>📝 Anotações / Descrição</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Digite aqui a descrição, link de referência, observações..."
          style={{ fontSize: 13, lineHeight: 1.5, minHeight: 70 }}
        />
      </div>

      {error && (
        <div style={{ fontSize: 12, color: "#fc8181", background: "hsl(0 63% 10%)", padding: "8px 12px", borderRadius: 8 }}>{error}</div>
      )}

      <button
        onClick={handleSave}
        disabled={saving || (!hasPendingChanges && !saved)}
        style={{
          background: saved ? "hsl(144 61% 30%)" : hasPendingChanges ? "hsl(210 100% 60%)" : "hsl(216 34% 17%)",
          color: saved ? "#68d391" : hasPendingChanges ? "#000" : "hsl(215 16% 40%)",
          border: "none",
          borderRadius: 8,
          padding: "9px 0",
          fontWeight: 600,
          fontSize: 13,
          cursor: saving || (!hasPendingChanges && !saved) ? "not-allowed" : "pointer",
          transition: "all 0.2s",
        }}
      >
        {saving ? "Salvando..." : saved ? "✓ Salvo!" : hasPendingChanges ? "Salvar Alterações" : "Sem alterações"}
      </button>
    </div>
  );
}

type FilterType = "all" | "no-image";

export default function App() {
  const [token, setTokenState] = useState<string | null>(getToken());
  const [user, setUser] = useState<any>(null);
  const [digimons, setDigimons] = useState<DigimonEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("no-image");
  const [rarity, setRarity] = useState("ALL");
  const [sortBy, setSortBy] = useState<"name" | "rarity" | "phase">("name");
  const [savedLocal, setSavedLocal] = useState<Record<number, { description: string; hasImage: boolean }>>({});

  const handleLogin = (tok: string, u: any) => {
    setTokenState(tok);
    setUser(u);
  };

  const handleLogout = () => {
    setToken(null);
    setTokenState(null);
    setUser(null);
    setDigimons([]);
  };

  const loadDigimons = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchDigimons();
      setDigimons(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) loadDigimons();
  }, [token, loadDigimons]);

  const handleSave = async (id: number, payload: any) => {
    await updateDigimon(id, payload);
    setSavedLocal(prev => ({
      ...prev,
      [id]: {
        description: payload.description ?? prev[id]?.description ?? "",
        hasImage: payload.imageBase64 ? true : prev[id]?.hasImage ?? false,
      }
    }));
    setDigimons(prev => prev.map(d => d.id === id ? {
      ...d,
      description: payload.description ?? d.description,
      hasImage: payload.imageBase64 ? true : d.hasImage,
      isActive: payload.isActive ?? d.isActive,
    } : d));
  };

  const rarities = ["ALL", ...Array.from(new Set(digimons.map(d => d.rarity))).sort()];

  const filtered = digimons
    .filter(d => filter === "no-image" ? !d.hasImage : true)
    .filter(d => rarity === "ALL" ? true : d.rarity === rarity)
    .filter(d => !search || d.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "rarity") return a.rarity.localeCompare(b.rarity);
      if (sortBy === "phase") return (a.phase || "").localeCompare(b.phase || "");
      return 0;
    });

  const noImageCount = digimons.filter(d => !d.hasImage).length;
  const totalCount = digimons.length;

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div style={{ minHeight: "100vh", background: "hsl(224 71% 4%)" }}>
      <div style={{
        background: "hsl(224 71% 6%)",
        borderBottom: "1px solid hsl(216 34% 12%)",
        padding: "0 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 60,
        position: "sticky",
        top: 0,
        zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 24 }}>🦎</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "hsl(210 100% 75%)" }}>Gerenciador de Digimons</div>
            <div style={{ fontSize: 11, color: "hsl(215 16% 45%)" }}>
              {noImageCount} sem imagem / {totalCount} total
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={loadDigimons} style={{ background: "hsl(216 34% 17%)", color: "hsl(213 31% 80%)", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, cursor: "pointer" }}>
            🔄 Atualizar
          </button>
          <span style={{ fontSize: 12, color: "hsl(215 16% 50%)" }}>{user?.username}</span>
          <button onClick={handleLogout} style={{ background: "transparent", color: "hsl(215 16% 50%)", border: "1px solid hsl(216 34% 17%)", borderRadius: 8, padding: "7px 14px", fontSize: 12, cursor: "pointer" }}>
            Sair
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 20px" }}>
        <div style={{
          background: "hsl(224 71% 8%)",
          border: "1px solid hsl(216 34% 17%)",
          borderRadius: 14,
          padding: 20,
          marginBottom: 24,
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          alignItems: "flex-end",
        }}>
          <div style={{ flex: "1 1 200px", minWidth: 180 }}>
            <label style={{ fontSize: 11, color: "hsl(215 16% 57%)", marginBottom: 5, display: "block" }}>🔍 Buscar</label>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nome do Digimon..." />
          </div>
          <div style={{ flex: "0 0 auto" }}>
            <label style={{ fontSize: 11, color: "hsl(215 16% 57%)", marginBottom: 5, display: "block" }}>Mostrar</label>
            <div style={{ display: "flex", gap: 6 }}>
              {[
                { value: "no-image", label: `📷 Sem imagem (${noImageCount})` },
                { value: "all", label: `📋 Todos (${totalCount})` },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFilter(opt.value as FilterType)}
                  style={{
                    background: filter === opt.value ? "hsl(210 100% 60%)" : "hsl(216 34% 17%)",
                    color: filter === opt.value ? "#000" : "hsl(213 31% 75%)",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 14px",
                    fontSize: 12,
                    fontWeight: filter === opt.value ? 700 : 400,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >{opt.label}</button>
              ))}
            </div>
          </div>
          <div style={{ flex: "0 0 140px" }}>
            <label style={{ fontSize: 11, color: "hsl(215 16% 57%)", marginBottom: 5, display: "block" }}>Raridade</label>
            <select value={rarity} onChange={e => setRarity(e.target.value)}>
              {rarities.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div style={{ flex: "0 0 130px" }}>
            <label style={{ fontSize: 11, color: "hsl(215 16% 57%)", marginBottom: 5, display: "block" }}>Ordenar por</label>
            <select value={sortBy} onChange={e => setSortBy(e.target.value as any)}>
              <option value="name">Nome</option>
              <option value="rarity">Raridade</option>
              <option value="phase">Fase</option>
            </select>
          </div>
        </div>

        {error && (
          <div style={{ background: "hsl(0 63% 10%)", border: "1px solid hsl(0 63% 31%)", borderRadius: 10, padding: "14px 18px", marginBottom: 20, color: "#fc8181", fontSize: 14 }}>
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "hsl(215 16% 45%)" }}>
            <div style={{ fontSize: 36, marginBottom: 16 }}>⏳</div>
            <div>Carregando Digimons...</div>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "hsl(215 16% 45%)" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: "hsl(213 31% 70%)" }}>Nenhum Digimon encontrado</div>
            <div style={{ fontSize: 13, marginTop: 8 }}>
              {filter === "no-image" ? "Todos os Digimons já têm imagem! 🎉" : "Tente ajustar os filtros."}
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: 13, color: "hsl(215 16% 45%)", marginBottom: 16 }}>
              Mostrando <b style={{ color: "hsl(213 31% 80%)" }}>{filtered.length}</b> Digimons
            </div>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
              gap: 16,
            }}>
              {filtered.map(digi => (
                <DigimonCard key={digi.id} digi={digi} onSave={handleSave} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
