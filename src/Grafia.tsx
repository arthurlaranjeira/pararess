import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import {
  BookOpen, Brain, CalendarClock, Check, ChevronRight, CircleHelp,
  RotateCcw, Search, Sparkles, Target, Plus, X
} from "lucide-react";
import "./Grafia.css";

type Difficulty = "ortografia" | "acentuacao" | "pronuncia" | "distincao_semantica";
type Status = "nova" | "aprendizagem" | "dominada";
type Mode = "familiarizacao" | "recuperacao_ativa" | "revisao";

type Word = {
  id: string;
  word: string;
  common_error: string | null;
  difficulty_type: Difficulty;
  explanation: string;
  examples: string[] | null;
  personal: boolean;
};

type Progress = {
  id: string;
  reference_word_id: string | null;
  personal_word_id: string | null;
  status: Status;
  attempts: number;
  correct_count: number;
  incorrect_count: number;
  correct_recoveries: number;
  successful_sessions: number;
  last_success_session_id: string | null;
  consecutive_correct: number;
  last_attempt_at: string | null;
  next_review_at: string | null;
};

const emptyProgress = (word: Word): Partial<Progress> => ({
  reference_word_id: word.personal ? null : word.id,
  personal_word_id: word.personal ? word.id : null,
  status: "nova",
  attempts: 0,
  correct_count: 0,
  incorrect_count: 0,
  correct_recoveries: 0,
  successful_sessions: 0,
  last_success_session_id: null,
  consecutive_correct: 0,
  last_attempt_at: null,
  next_review_at: null,
});

const intervals = [1, 3, 7, 14, 30, 60];

function normalize(value: string) {
  return value.trim().normalize("NFC").toLocaleLowerCase("pt-BR").replace(/\s+/g, " ");
}

function difficultyLabel(value: Difficulty) {
  return ({
    ortografia: "Ortografia",
    acentuacao: "Acentuação",
    pronuncia: "Pronúncia",
    distincao_semantica: "Distinção semântica",
  })[value] ?? value;
}

function formatDate(value: string | null) {
  if (!value) return "Ainda não revisada";
  return new Date(value).toLocaleDateString("pt-BR");
}

export default function Grafia() {
  const [words, setWords] = useState<Word[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<Mode>("recuperacao_ativa");
  const [selectedId, setSelectedId] = useState("");
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<"correct" | "incorrect" | null>(null);
  const [search, setSearch] = useState("");
  const [showPersonalForm, setShowPersonalForm] = useState(false);
  const [personalWord, setPersonalWord] = useState("");
  const [personalError, setPersonalError] = useState("");
  const [personalType, setPersonalType] = useState<Difficulty>("ortografia");
  const [personalExplanation, setPersonalExplanation] = useState("");
  const [personalExamples, setPersonalExamples] = useState("");
  const [view, setView] = useState<"estudar" | "progresso">("estudar");
  const [sessionId] = useState(() => crypto.randomUUID());

  async function loadData() {
    setLoading(true);
    setError("");
    const [referenceResult, personalResult, progressResult] = await Promise.all([
      supabase.from("grafia_reference_words").select("*").order("word"),
      supabase.from("grafia_personal_words").select("*").order("created_at", { ascending: false }),
      supabase.from("grafia_progress").select("*"),
    ]);

    const failed = referenceResult.error || personalResult.error || progressResult.error;
    if (failed) {
      setError("Não foi possível carregar Grafia: " + failed.message);
      setLoading(false);
      return;
    }

    const reference: Word[] = (referenceResult.data ?? []).map((item: any) => ({ ...item, personal: false }));
    const personal: Word[] = (personalResult.data ?? []).map((item: any) => ({ ...item, personal: true }));
    setWords([...personal, ...reference]);
    setProgress((progressResult.data ?? []) as Progress[]);
    setLoading(false);
  }

  useEffect(() => { void loadData(); }, []);

  const progressByWord = useMemo(() => {
    const map = new Map<string, Progress>();
    progress.forEach((item) => {
      const key = item.personal_word_id ? `p:${item.personal_word_id}` : `r:${item.reference_word_id}`;
      map.set(key, item);
    });
    return map;
  }, [progress]);

  function getProgress(word: Word) {
    return progressByWord.get(`${word.personal ? "p" : "r"}:${word.id}`);
  }

  const selectedWord = words.find((word) => word.id === selectedId) ?? null;
  const selectedProgress = selectedWord ? getProgress(selectedWord) : undefined;

  const counts = useMemo(() => ({
    nova: words.filter((word) => (getProgress(word)?.status ?? "nova") === "nova").length,
    aprendizagem: words.filter((word) => getProgress(word)?.status === "aprendizagem").length,
    dominada: words.filter((word) => getProgress(word)?.status === "dominada").length,
  }), [words, progress]);

  function chooseAutomatic() {
    const available = words.filter((word) => {
      const p = getProgress(word);
      return !p || p.status !== "dominada" || (p.next_review_at && new Date(p.next_review_at) <= new Date());
    });
    if (!available.length) {
      setSelectedId("");
      setNotice("Todas as palavras estão dominadas. Você pode escolher uma manualmente para revisar.");
      return;
    }

    const now = Date.now();
    const rank = (word: Word) => {
      const p = getProgress(word);
      if (word.personal && (!p || p.status !== "dominada")) return 0;
      if (p?.next_review_at && new Date(p.next_review_at).getTime() <= now) return 1;
      if (p?.status === "aprendizagem") return 2;
      if (p?.incorrect_count && p.incorrect_count > 0) return 3;
      if (!p || p.status === "nova") return 4;
      return 5;
    };
    const sorted = [...available].sort((a, b) => rank(a) - rank(b));
    const bestRank = rank(sorted[0]);
    const pool = sorted.filter((word) => rank(word) === bestRank);
    const next = pool[Math.floor(Math.random() * pool.length)];
    setSelectedId(next.id);
    setAnswer("");
    setResult(null);
    setNotice("");
  }

  useEffect(() => {
    if (words.length && !selectedId) chooseAutomatic();
  }, [words.length]);

  async function ensureProgress(word: Word) {
    const existing = getProgress(word);
    if (existing) return existing;

    const payload = {
      user_id: (await supabase.auth.getUser()).data.user?.id,
      ...emptyProgress(word),
    };
    const { data, error } = await supabase.from("grafia_progress").insert(payload).select("*").single();
    if (error) throw error;
    const created = data as Progress;
    setProgress((current) => [...current, created]);
    return created;
  }

  async function saveAttempt(isCorrect: boolean) {
    if (!selectedWord || saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const userResult = await supabase.auth.getUser();
      const userId = userResult.data.user?.id;
      if (!userId) throw new Error("Sua sessão expirou. Entre novamente.");

      const current = await ensureProgress(selectedWord);
      const typed = answer.trim();
      const attemptPayload = {
        user_id: userId,
        reference_word_id: selectedWord.personal ? null : selectedWord.id,
        personal_word_id: selectedWord.personal ? selectedWord.id : null,
        mode: mode === "familiarizacao" ? "familiarizacao" : "recuperacao_ativa",
        typed_answer: typed,
        is_correct: isCorrect,
        session_id: sessionId,
      };
      const { error: attemptError } = await supabase.from("grafia_attempts").insert(attemptPayload);
      if (attemptError) throw attemptError;

      const nextConsecutive = isCorrect && mode !== "familiarizacao" ? (current.consecutive_correct ?? 0) + 1 : isCorrect ? current.consecutive_correct : 0;
      const successfulSession = isCorrect && mode !== "familiarizacao" && current.last_success_session_id !== sessionId;
      const nextSessions = (current.successful_sessions ?? 0) + (successfulSession ? 1 : 0);
      const nextRecoveries = (current.correct_recoveries ?? 0) + (isCorrect && mode !== "familiarizacao" ? 1 : 0);
      const mastered = nextRecoveries >= 18 && nextSessions >= 3;
      const interval = intervals[Math.min(Math.max(nextConsecutive - 1, 0), intervals.length - 1)];
      const nextReview = new Date(Date.now() + (isCorrect && mode !== "familiarizacao" ? interval : 1) * 86400000).toISOString();

      const updated = {
        attempts: (current.attempts ?? 0) + 1,
        correct_count: (current.correct_count ?? 0) + (isCorrect ? 1 : 0),
        incorrect_count: (current.incorrect_count ?? 0) + (!isCorrect ? 1 : 0),
        correct_recoveries: nextRecoveries,
        successful_sessions: nextSessions,
        last_success_session_id: successfulSession ? sessionId : current.last_success_session_id,
        consecutive_correct: nextConsecutive,
        status: mastered ? "dominada" : "aprendizagem",
        last_attempt_at: new Date().toISOString(),
        next_review_at: nextReview,
        updated_at: new Date().toISOString(),
      };
      const { data, error: updateError } = await supabase.from("grafia_progress").update(updated).eq("id", current.id).select("*").single();
      if (updateError) throw updateError;
      setProgress((all) => all.map((item) => item.id === current.id ? data as Progress : item));
      setResult(isCorrect ? "correct" : "incorrect");
      if (mastered) setNotice("Esta palavra atingiu o critério de domínio. Ela continua registrada e poderá ser revisada.");
    } catch (err: any) {
      setError(err?.message ?? "Não foi possível registrar a tentativa.");
    } finally {
      setSaving(false);
    }
  }

  async function addPersonalWord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const userResult = await supabase.auth.getUser();
      const userId = userResult.data.user?.id;
      if (!userId) throw new Error("Sua sessão expirou.");
      const { error } = await supabase.from("grafia_personal_words").insert({
        user_id: userId,
        word: personalWord.trim(),
        common_error: personalError.trim() || null,
        difficulty_type: personalType,
        explanation: personalExplanation.trim() || "Palavra adicionada ao seu vocabulário pessoal de estudo.",
        examples: personalExamples.split("\n").map((line) => line.trim()).filter(Boolean),
      });
      if (error) throw error;
      setPersonalWord("");
      setPersonalError("");
      setPersonalExplanation("");
      setPersonalExamples("");
      setShowPersonalForm(false);
      await loadData();
      setNotice("Palavra pessoal adicionada. Ela terá prioridade nas próximas seleções.");
    } catch (err: any) {
      setError(err?.message ?? "Não foi possível cadastrar a palavra.");
    } finally {
      setSaving(false);
    }
  }

  const filteredWords = words.filter((word) =>
    `${word.word} ${word.common_error ?? ""} ${word.explanation}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"))
  );

  if (loading) return <section className="grafia-page"><p className="grafia-loading">Preparando seu estudo de grafia...</p></section>;

  return (
    <section className="grafia-page">
      <header className="grafia-intro">
        <span className="grafia-eyebrow">EIXO 04 · ESCRITA E PRECISÃO</span>
        <h2>A forma exata<br />da <em>palavra.</em></h2>
        <p>Um estudo contínuo da grafia, da acentuação, da pronúncia e das distinções de sentido.</p>
        <div className="grafia-stats">
          <div><strong>{words.length}</strong><span>PALAVRAS NO BANCO</span></div>
          <div><strong>{counts.aprendizagem}</strong><span>EM APRENDIZAGEM</span></div>
          <div><strong>{counts.dominada}</strong><span>DOMINADAS</span></div>
        </div>
      </header>

      <nav className="grafia-tabs">
        <button className={view === "estudar" ? "active" : ""} onClick={() => setView("estudar")}><BookOpen size={16}/> Estudar</button>
        <button className={view === "progresso" ? "active" : ""} onClick={() => setView("progresso")}><Target size={16}/> Meu progresso</button>
      </nav>

      {error && <p className="grafia-alert error">{error}</p>}
      {notice && <p className="grafia-alert">{notice}</p>}

      {view === "estudar" ? (
        <div className="grafia-layout">
          <main className="grafia-study">
            <div className="grafia-section-top">
              <div><span className="grafia-eyebrow">PRÁTICA INDIVIDUAL</span><h3>Escolha como estudar</h3></div>
              <button className="grafia-text-button" onClick={() => setShowPersonalForm(true)}><Plus size={16}/> Adicionar palavra</button>
            </div>
            <div className="grafia-mode-grid">
              <button className={mode === "familiarizacao" ? "selected" : ""} onClick={() => { setMode("familiarizacao"); setResult(null); setAnswer(""); }}>
                <BookOpen/><strong>Familiarização</strong><span>Observe a forma correta, o sentido e os exemplos.</span>
              </button>
              <button className={mode === "recuperacao_ativa" ? "selected" : ""} onClick={() => { setMode("recuperacao_ativa"); setResult(null); setAnswer(""); }}>
                <Brain/><strong>Recuperação ativa</strong><span>Escreva a palavra sem vê-la antes.</span>
              </button>
              <button className={mode === "revisao" ? "selected" : ""} onClick={() => { setMode("revisao"); setResult(null); setAnswer(""); }}>
                <CalendarClock/><strong>Revisão espaçada</strong><span>Retome palavras nos intervalos programados.</span>
              </button>
            </div>

            <div className="grafia-word-panel">
              <div className="grafia-word-heading">
                <div><span className="grafia-eyebrow">{mode === "familiarizacao" ? "OBSERVAR E REESCREVER" : mode === "revisao" ? "RETENÇÃO AO LONGO DO TEMPO" : "LEMBRAR SEM CONSULTAR"}</span><h3>{mode === "familiarizacao" ? "Familiarização" : mode === "revisao" ? "Revisão" : "Recuperação ativa"}</h3></div>
                <span className="grafia-kind">{selectedWord ? difficultyLabel(selectedWord.difficulty_type) : "—"}</span>
              </div>

              {selectedWord ? (
                <>
                  <div className="grafia-prompt">
                    {mode === "familiarizacao" ? (
                      <>
                        <span>FORMA CORRETA</span><strong>{selectedWord.word}</strong>
                        {selectedWord.common_error && <small>Forma frequentemente confundida: {selectedWord.common_error}</small>}
                        <p>{selectedWord.explanation}</p>
                        {!!selectedWord.examples?.length && <ul>{selectedWord.examples.map((example, i) => <li key={i}>{example}</li>)}</ul>}
                      </>
                    ) : (
                      <>
                        <span>ESCREVA A PALAVRA ESTUDADA</span>
                        {selectedWord.difficulty_type === "distincao_semantica" && <p>{selectedWord.explanation}</p>}
                        {selectedWord.difficulty_type !== "distincao_semantica" && selectedWord.common_error && <p>Qual é a grafia correta desta forma: <strong>{selectedWord.common_error}</strong>?</p>}
                        {selectedWord.difficulty_type === "pronuncia" && <p>{selectedWord.explanation}</p>}
                      </>
                    )}
                  </div>

                  <form className="grafia-answer-form" onSubmit={(event) => { event.preventDefault(); void saveAttempt(normalize(answer) === normalize(selectedWord.word)); }}>
                    <label htmlFor="grafia-answer">{mode === "familiarizacao" ? "Reescreva a palavra" : "Sua resposta"}</label>
                    <div className="grafia-answer-row">
                      <input id="grafia-answer" value={answer} onChange={(e) => { setAnswer(e.target.value); setResult(null); }} placeholder="Digite aqui..." autoComplete="off" />
                      <button type="submit" disabled={!answer.trim() || saving}>{saving ? "Salvando..." : "Conferir"} <ChevronRight size={17}/></button>
                    </div>
                  </form>

                  {result && <div className={`grafia-feedback ${result}`}>
                    {result === "correct" ? <><Check size={18}/><div><strong>Resposta correta.</strong><span>{mode === "familiarizacao" ? "A reescrita foi registrada." : "Boa recuperação. A próxima revisão foi programada."}</span></div></> : <><CircleHelp size={18}/><div><strong>A forma correta é “{selectedWord.word}”.</strong><span>O erro foi registrado e esta palavra voltará a aparecer.</span></div></>}
                  </div>}

                  <div className="grafia-word-footer">
                    <span>{selectedProgress ? `${selectedProgress.correct_count} acertos · ${selectedProgress.incorrect_count} erros` : "Primeiro contato com esta palavra"}</span>
                    <button onClick={chooseAutomatic}><Sparkles size={16}/> Próxima palavra</button>
                  </div>
                </>
              ) : <p className="grafia-empty">Não há palavras disponíveis nesta seleção.</p>}
            </div>
          </main>

          <aside className="grafia-sidebar">
            <div className="grafia-search"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar palavra..." /></div>
            <div className="grafia-list-heading"><strong>Banco de palavras</strong><span>{filteredWords.length}</span></div>
            <div className="grafia-word-list">
              {filteredWords.slice(0, 60).map((word) => {
                const p = getProgress(word);
                return <button key={`${word.personal ? "p" : "r"}-${word.id}`} className={selectedId === word.id ? "active" : ""} onClick={() => { setSelectedId(word.id); setAnswer(""); setResult(null); }}>
                  <span><strong>{word.word}</strong><small>{word.personal ? "Pessoal" : difficultyLabel(word.difficulty_type)}</small></span>
                  <i className={p?.status ?? "nova"} />
                </button>;
              })}
              {!filteredWords.length && <p className="grafia-empty-small">Nenhuma palavra encontrada.</p>}
            </div>
            <p className="grafia-legend"><i className="nova"/> Nova <i className="aprendizagem"/> Em aprendizagem <i className="dominada"/> Dominada</p>
          </aside>
        </div>
      ) : (
        <section className="grafia-progress-page">
          <div className="grafia-progress-cards">
            <article><span>NOVAS</span><strong>{counts.nova}</strong><small>Ainda não estudadas</small></article>
            <article><span>EM APRENDIZAGEM</span><strong>{counts.aprendizagem}</strong><small>Precisam de novas recuperações</small></article>
            <article><span>DOMINADAS</span><strong>{counts.dominada}</strong><small>Continuam disponíveis para revisão</small></article>
          </div>
          <div className="grafia-section-top"><div><span className="grafia-eyebrow">HISTÓRICO INDIVIDUAL</span><h3>Palavras estudadas</h3></div></div>
          <div className="grafia-progress-table">
            {words.filter((word) => getProgress(word)).map((word) => {
              const p = getProgress(word)!;
              return <article key={`${word.personal ? "p" : "r"}-${word.id}`}>
                <div><strong>{word.word}</strong><span>{word.personal ? "Palavra pessoal" : difficultyLabel(word.difficulty_type)}</span></div>
                <span className={`grafia-status ${p.status}`}>{p.status === "nova" ? "Nova" : p.status === "aprendizagem" ? "Em aprendizagem" : "Dominada"}</span>
                <small>{p.correct_count} acertos · {p.incorrect_count} erros</small>
                <small>Última tentativa: {formatDate(p.last_attempt_at)}</small>
                <small>Próxima revisão: {formatDate(p.next_review_at)}</small>
              </article>;
            })}
            {!progress.length && <p className="grafia-empty">Seu histórico aparecerá aqui conforme você estudar.</p>}
          </div>
        </section>
      )}

      {showPersonalForm && <div className="grafia-modal-backdrop" onClick={() => setShowPersonalForm(false)}>
        <form className="grafia-modal" onSubmit={addPersonalWord} onClick={(event) => event.stopPropagation()}>
          <header><div><span className="grafia-eyebrow">VOCABULÁRIO INDIVIDUAL</span><h3>Adicionar palavra</h3></div><button type="button" onClick={() => setShowPersonalForm(false)}><X/></button></header>
          <label>Forma correta<input value={personalWord} onChange={(e) => setPersonalWord(e.target.value)} required placeholder="Ex.: imprescindível"/></label>
          <label>Forma em que você errou (opcional)<input value={personalError} onChange={(e) => setPersonalError(e.target.value)} placeholder="Ex.: imprescindivel"/></label>
          <label>Categoria<select value={personalType} onChange={(e) => setPersonalType(e.target.value as Difficulty)}><option value="ortografia">Ortografia</option><option value="acentuacao">Acentuação</option><option value="pronuncia">Pronúncia</option><option value="distincao_semantica">Distinção semântica</option></select></label>
          <label>Explicação<textarea value={personalExplanation} onChange={(e) => setPersonalExplanation(e.target.value)} rows={3} placeholder="O que você precisa lembrar sobre esta palavra?"/></label>
          <label>Exemplos (um por linha)<textarea value={personalExamples} onChange={(e) => setPersonalExamples(e.target.value)} rows={2} placeholder="Escreva frases de exemplo..."/></label>
          <button className="grafia-save" type="submit" disabled={saving}>{saving ? "Salvando..." : "Adicionar ao meu banco"}</button>
        </form>
      </div>}
    </section>
  );
}
