
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AudioLines, Feather, BookOpenText, Library, Search,
  Plus, ArrowUpRight, LogOut, LockKeyhole, UploadCloud,
  FileText, File, Trash2, X, Download
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./App.css";
import "./Oralidades.css";
import Poesia from "./Poesia.tsx";
import Grafia from "./Grafia.tsx";

type Area = "oralidades" | "poesia" | "prosa";

type Material = {
  id: string;
  user_id: string;
  title: string;
  area: Area;
  description: string | null;
  file_name: string;
  file_path: string;
  file_type: string | null;
  created_at: string;
};

const areas = [
  {
    number: "01",
    name: "Oralidades",
    description: "A palavra antes de ser escrita. Fala, pronúncia, leitura e expressão.",
    detail: "VOZ · DICÇÃO · LEITURA",
    color: "oralidades",
    icon: AudioLines,
  },
  {
    number: "02",
    name: "Poesia",
    description: "O trabalho com o verso, o ritmo, a imagem e as possibilidades da palavra.",
    detail: "VERSO · RITMO · CRIAÇÃO",
    color: "poesia",
    icon: Feather,
  },
  {
    number: "03",
    name: "Prosa",
    description: "A construção do pensamento pela narrativa, descrição e escrita.",
    detail: "NARRATIVA · ENSAIO · ESCRITA",
    color: "prosa",
    icon: BookOpenText,
  },
  {
    number: "04",
    name: "Grafia",
    description: "A precisão da escrita: ortografia, acentuação, pronúncia e sentido.",
    detail: "ORTOGRAFIA · ACENTUAÇÃO · SENTIDO",
    color: "grafia",
    icon: BookOpenText,
  },
];

type ReadingText = {
  id: string;
  title: string;
  focus: string;
  content: string;
  featured?: boolean;
};

const oralidadeTexts: ReadingText[] = [
  {
    id: "I", title: "A Marta e a horta", focus: "R em diferentes posições", featured: true,
    content: "A Marta abriu a porta da horta cedo. A torta que ela fez ontem ficou morta na forma, torta de um lado, e ela riu sozinha: que sorte a dela ter força para recomeçar. Desceu até o porto. O barco estava morto, torto no bordo, e o surdo do turco que cuidava dele range e torce quando alguém se aproxima. O verde do muro cobre a tarde, e o termo do contrato que ele assinou é firme: nada de furto, nada de pressa. Ela corta a corda, força a porta do galpão e encontra a carta. Estava partida ao meio, mas farta de palavras. A firma do norte mandava o curso para a turma do circo, e o curto prazo assustava. Marta perde o cerne da questão, firma o pé no chão duro e parte de novo. Antes do circo abrir, ela quer o verde do muro pintado, a torta refeita, o barco no porto e a carta entregue. No fim da tarde, ela respira. A horta está farta, a porta fechada, a torta inteira. Morta mesmo, só a pressa."
  },
  {
    id: "II", title: "A moça e o sossego", focus: "S e Z",
    content: "A moça saiu de casa cedo. Levou o saco, o suco e a rosa que ganhou na missa. O sino tocou, o silêncio voltou, e ela seguiu sem pressa. Na sala da empresa, a mesa estava suja de poeira. A classe toda assistiu à cena sem susto: o sapo saiu do saco, passou pela cadeira e sumiu na caixa. Isso é coisa séria, disse o chefe, com a crise na frase e o riso preso. A moça precisa de sossego. Sentou, pediu sopa, soprou a sopa, sorriu. A base do aviso é simples: sala limpa, mesa posta, saco fechado, sino calado. Nosso passo é lento, mas seguro. A rosa secou, a casa ficou silenciosa, e o sossego voltou para a mesa dela."
  },
  {
    id: "III", title: "A proposta", focus: "Leitura contínua, pausas e clareza",
    content: "Embora a proposta apresentada na reunião parecesse simples, os detalhes que ela trazia escondiam problemas que só apareceram quando o prazo, já apertado, ficou impossível. Tarde demais chegou a resposta que todos esperavam desde a manhã. Poucos, naquela sala, entenderam o que o diretor quis dizer. Nunca, em nenhum momento daquela discussão, alguém mencionou o custo real da obra. Ele disse — e repetiu, olhando para todos — que não aceitaria a proposta; ela, porém, já havia assinado o documento, o que deixava a situação, no mínimo, delicada. O relatório (que ninguém pediu, mas que todos leram) apontava três problemas: o prazo, que era curto; o orçamento, que era menor ainda; e a equipe, que já estava sobrecarregada. Quando o projeto começou, ninguém imaginava que a parte mais difícil não seria o trabalho em si, mas a comunicação entre as pessoas envolvidas, cada uma com sua própria leitura do que havia sido combinado, e foi só quando o primeiro prazo estourou, e as reuniões passaram a acontecer duas vezes por semana, que ficou claro, para todos, que o problema não estava na execução, mas naquilo que nunca havia sido dito com clareza suficiente."
  },
  {
    id: "IV", title: "O xadrez", focus: "X e CH", featured: true,
    content: "O xadrez começou cedo naquela vez. Ele fez a primeira jogada às dez, sem rapidez, com lucidez, e talvez tenha sido por isso que ganhou. A altivez do adversário não durou. O xadrez é assim: quem fez a jogada certa na vez certa leva. Ele fez, fez de novo, fez mais uma, e o tabuleiro de xadrez foi ficando vazio. Às dez e dez, a partida de xadrez acabou. Talvez ele jogue de novo na vez que vem. Talvez não. O xadrez não promete nada — só fez o que fez, e a rapidez de nada valeu sem lucidez. Ele guardou o xadrez na caixa, fez silêncio, e ficou ali, olhando o tabuleiro fechado, com aquela altivez quieta de quem sabe que fez o suficiente."
  },
  {
    id: "IX", title: "O porteiro e a carta", focus: "R em final de sílaba",
    content: "O porteiro chegou cedo para abrir o portão. Havia uma carta sobre a mesa, perto da janela. Era uma correspondência antiga, escrita por alguém que partira havia muitos anos. Ele abriu o envelope, percorreu as primeiras linhas e parou. A carta falava de um lugar distante, de uma tarde de inverno e de uma promessa que parecia esquecida. Guardou o papel no bolso, atravessou o corredor e tornou a fechar a porta. Antes de partir, olhou para trás. Por um instante, pareceu recordar alguma coisa. Depois, seguiu seu caminho."
  },
  {
    id: "X", title: "A cidade e seus ruídos", focus: "R em fala encadeada",
    content: "Era tarde quando o trem atravessou a estação. Na plataforma, algumas pessoas esperavam em silêncio, enquanto outras procuravam seus lugares. Um homem carregava uma mala marrom; uma senhora segurava flores; duas crianças corriam perto da escada. O relógio marcava quatro horas. Do outro lado da rua, o mercado começava a fechar. Havia carros, conversas, passos apressados e o rumor distante de uma obra. A cidade parecia nunca parar. Mesmo assim, entre uma partida e outra, havia pequenos intervalos de tranquilidade."
  },
  {
    id: "XI", title: "A palavra e a voz", focus: "Fluidez, pausas e expressividade",
    content: "Falar é mais do que pronunciar palavras. É escolher um ritmo, organizar pensamentos e perceber o efeito de cada som. Uma frase pode ser breve e ainda assim carregar uma ideia inteira. Pode ser longa, cheia de interrupções, e conservar sua clareza. A voz percorre caminhos diferentes: às vezes se aproxima, às vezes se afasta; às vezes insiste, às vezes apenas sugere. Aprender a falar também é aprender a escutar. E talvez seja nesse intervalo entre a palavra pronunciada e a palavra compreendida que a linguagem encontre sua maior força."
  }
];

const tongueTwisters = [
  { id: "V", title: "Trava-línguas", focus: "R e encontros consonantais", items: [
    "Três pratos de trigo para três tigres tristes.",
    "O rato roeu a roupa do rei de Roma e a rainha, com raiva, resolveu remendar.",
    "A aranha arranha a jarra, a jarra arranha a aranha.",
    "O berro que o berrante berra é o berro do berrante, não é o berro que eu berro.",
    "Pedro, o porteiro do portão, porta o porto do portão do Pedro."
  ]},
  { id: "VI", title: "Trava-línguas", focus: "S, P e combinações", items: [
    "O sabiá não sabia que o sábio sabia que o sabiá não sabia assobiar.",
    "A aranha da casa da moça assusta a moça, mas a moça não sai da casa.",
    "Se o papa papasse papa, se o papa papasse papa, o papa papava papa.",
    "A sapa secou a sopa, a sopa secou a sapa.",
    "Três mil e trezentos e trinta e três tigres tragavam três pratos de trigo."
  ]},
  { id: "VII", title: "Trava-línguas", focus: "P, T e articulação", items: [
    "O peito do pé de Pedro é preto, e quem disser que o peito do pé de Pedro é preto tem o peito do pé mais preto que o peito do pé de Pedro.",
    "Bote a bota no bote, e o bote na bota.",
    "O tempo perguntou ao tempo quanto tempo o tempo tem."
  ]},
  { id: "VIII", title: "Trava-línguas", focus: "X, CH e CHU", items: [
    "O xerife xeretou o xará xexelento no xadrez.",
    "Chove chuva, chove sem parar, e o chuveiro do Chico chove chuchu.",
    "A chácara do Chico tem chuchu, chuchu tem a chácara do Chico."
  ]},
  { id: "XII", title: "Trava-línguas", focus: "R em final de sílaba", items: [
    "O porteiro trancou a porta do quarto antes de partir.",
    "A carta de Marta atravessou quatro ruas antes de chegar.",
    "O ferreiro forjou quatro ferraduras para o cavalo marrom.",
    "Perto do porto, o barco de Pedro partiu antes do previsto.",
    "Três trabalhadores transportaram trinta troncos pela estrada.",
    "O diretor pediu ao escritor que reescrevesse o primeiro parágrafo."
  ]},
  { id: "XIII", title: "Trava-línguas", focus: "Precisão e velocidade", items: [
    "O rato correu pela rua, mas errou a rota e retornou.",
    "Rita retratou o retrato de Roberto três vezes.",
    "Quatro freiras francesas fizeram quatro frangos fritos.",
    "O príncipe prudente preferiu procurar primeiro o próprio professor.",
    "A rara arara azul arrepiou as asas ao redor da árvore."
  ]}
];

function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
const [currentPage, setCurrentPage] = useState<"inicio" | "oralidades" | "poesia" | "grafia">("inicio");  const [selectedReading, setSelectedReading] = useState("I");

  const [materials, setMaterials] = useState<Material[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState("");
  const [area, setArea] = useState<Area>("poesia");
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setLoading(false);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadMaterials() {
    if (!session?.user?.id) return;

    setLoadingMaterials(true);

    const { data, error } = await supabase
      .from("materials")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setUploadError("Não foi possível carregar o acervo: " + error.message);
    } else {
      setMaterials((data ?? []) as Material[]);
    }

    setLoadingMaterials(false);
  }

  useEffect(() => {
    if (session) loadMaterials();
  }, [session]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        setMessage(
          data.session
            ? "Cadastro realizado! Bem-vindo ao acervo."
            : "Cadastro realizado! Confira seu e-mail para confirmar sua conta."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
      }
    } catch (err: unknown) {
  console.error("ERRO NO UPLOAD:", err);

  const details =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String(err.message)
        : String(err);

  setUploadError(details);
}
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  function openUpload() {
    setTitle("");
    setArea("poesia");
    setDescription("");
    setSelectedFile(null);
    setUploadError("");
    setUploadMessage("");
    setShowUpload(true);
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedFile || !session?.user?.id) {
      setUploadError("Selecione um arquivo antes de continuar.");
      return;
    }

    const extension = selectedFile.name.split(".").pop()?.toLowerCase();
    const allowedExtensions = ["pdf", "docx", "txt"];

    if (!extension || !allowedExtensions.includes(extension)) {
      setUploadError("Formato não permitido. Use PDF, DOCX ou TXT.");
      return;
    }

    if (selectedFile.size > 20 * 1024 * 1024) {
      setUploadError("O arquivo ultrapassa o limite de 20 MB.");
      return;
    }

    setUploading(true);
    setUploadError("");

    const userId = session.user.id;
    const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${userId}/${crypto.randomUUID()}-${safeName}`;

    try {
      const { error: storageError } = await supabase.storage
        .from("acervo")
        .upload(filePath, selectedFile, {
          contentType: selectedFile.type || "application/octet-stream",
          upsert: false,
        });

      if (storageError) throw storageError;

      const { error: databaseError } = await supabase
        .from("materials")
        .insert({
          user_id: userId,
          title: title.trim(),
          area,
          description: description.trim() || null,
          file_name: selectedFile.name,
          file_path: filePath,
          file_type: extension,
        });

      if (databaseError) {
        await supabase.storage.from("acervo").remove([filePath]);
        throw databaseError;
      }

      setUploadMessage("Material adicionado com sucesso!");
      setShowUpload(false);
      setTitle("");
      setDescription("");
      setSelectedFile(null);
      await loadMaterials();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Não foi possível enviar o arquivo."
      );
    } finally {
      setUploading(false);
    }
  }

  async function openMaterial(material: Material) {
    const { data, error } = await supabase.storage
      .from("acervo")
      .createSignedUrl(material.file_path, 600);

    if (error) {
      alert("Não foi possível abrir o documento: " + error.message);
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function deleteMaterial(material: Material) {
    const confirmed = window.confirm(
      `Deseja excluir "${material.title}" permanentemente?`
    );

    if (!confirmed) return;

    const { error: storageError } = await supabase.storage
      .from("acervo")
      .remove([material.file_path]);

    if (storageError) {
      alert("Erro ao excluir o arquivo: " + storageError.message);
      return;
    }

    const { error: databaseError } = await supabase
      .from("materials")
      .delete()
      .eq("id", material.id);

    if (databaseError) {
      alert("Erro ao excluir o registro: " + databaseError.message);
      return;
    }

    await loadMaterials();
  }

  if (loading) {
    return <div className="loading-screen">Preparando seu acervo...</div>;
  }

  if (!session) {
    return (
      <div className="auth-screen">
        <div className="auth-brand">
          <div className="auth-symbol">P.</div>
          <span>ESTUDO DA PALAVRA</span>
        </div>

        <div className="auth-card">
          <span className="eyebrow">UM ESPAÇO DE LINGUAGEM</span>
          <h1>
            {isRegister ? <>Comece sua<br /><em>jornada.</em></> : <>Bem-vindo<br />de <em>volta.</em></>}
          </h1>
          <p className="auth-description">
            {isRegister
              ? "Crie sua conta para começar a construir seu acervo pessoal."
              : "Entre para acessar seu espaço de estudo e criação."}
          </p>

          <form onSubmit={handleAuth}>
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Senha</label>
            <input
              id="password"
              type="password"
              placeholder="Mínimo de 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />

            {error && <p className="auth-error">{error}</p>}
            {message && <p className="auth-message">{message}</p>}

            <button className="auth-submit" type="submit" disabled={busy}>
              <LockKeyhole size={16} />
              {busy ? "Aguarde..." : isRegister ? "Criar minha conta" : "Entrar no acervo"}
            </button>
          </form>

          <div className="auth-switch">
            {isRegister ? "Já possui uma conta?" : "Ainda não tem uma conta?"}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
                setMessage("");
              }}
            >
              {isRegister ? "Entrar" : "Criar cadastro"}
            </button>
          </div>
        </div>

        <footer className="auth-footer">ORALIDADES · POESIA · PROSA</footer>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-symbol">P.</div>
          <div>
            <h1>Para ressuscitar<br />a língua.</h1>
            <span>ESTUDO DA PALAVRA</span>
          </div>
        </div>

        <div className="sidebar-label">ESPAÇO DE TRABALHO</div>

        <nav className="navigation">
          <button type="button" className={`nav-item ${currentPage === "inicio" ? "active" : ""}`} onClick={() => { setCurrentPage("inicio"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            <Library size={18} /><span>Início</span>
          </button>
          <button type="button" className={`nav-item ${currentPage === "oralidades" ? "active" : ""}`} onClick={() => { setCurrentPage("oralidades"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            <AudioLines size={18} /><span>Oralidades</span>
          </button>
<button
  type="button"
  className={`nav-item ${currentPage === "poesia" ? "active" : ""}`}
  onClick={() => {
    setCurrentPage("poesia");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }}
>
  <Feather size={18} />
  <span>Poesia</span>
</button>
          <a className="nav-item" href="#prosa"><BookOpenText size={18} /><span>Prosa</span></a>
          <button type="button" className={`nav-item ${currentPage === "grafia" ? "active" : ""}`} onClick={() => { setCurrentPage("grafia"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            <BookOpenText size={18} /><span>Grafia</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-quote">
            <span>UMA IDEIA</span>
            <p>A língua não é apenas um instrumento. É também um território.</p>
          </div>
          <span className="sidebar-version">VERSÃO 1.0 · 2026</span>
        </div>
      </aside>

      <main className="main-content" id="inicio">
        <header className="topbar">
          <span className="breadcrumb">ESPAÇO DE ESTUDO <b>/</b> {currentPage === "inicio"
  ? "INÍCIO"
  : currentPage === "oralidades"
    ? "ORALIDADES"
    : currentPage === "poesia"
      ? "POESIA"
      : "GRAFIA"}</span>
          <div className="topbar-actions">
            <button className="icon-button" aria-label="Pesquisar">
              <Search size={19} />
            </button>
            <span className="topbar-date">ACERVO PESSOAL</span>
            <button className="icon-button" onClick={handleLogout} title="Sair" aria-label="Sair">
              <LogOut size={19} />
            </button>
          </div>
        </header>

{currentPage === "grafia" ? (
  <Grafia />
) : currentPage === "poesia" ? (
  <Poesia />
) : currentPage === "oralidades" ? (          <section className="oralidades-page">
            <div className="oralidades-intro">
              <span className="eyebrow">EIXO 01 · VOZ, DICÇÃO E EXPRESSÃO</span>
              <h2>O corpo da <em>palavra.</em></h2>
              <p>Exercícios de articulação, leitura em voz alta e atenção aos sons da fala.</p>
            </div>

            <div className="oralidades-summary">
              <div><strong>07</strong><span>TEXTOS DE LEITURA</span></div>
              <div><strong>06</strong><span>CONJUNTOS DE TRAVA-LÍNGUAS</span></div>
              <div><strong>R</strong><span>FOCO DE PRÁTICA</span></div>
            </div>

            <section className="oralidade-block">
              <div className="section-heading">
                <div><span className="eyebrow">LEITURA E ARTICULAÇÃO</span><h3>Textos de prática</h3></div>
                <span className="section-count">I — XI</span>
              </div>
              <p className="oralidade-note">Os textos I e IV estão marcados como principais. Escolha um texto para abrir a leitura.</p>
              <div className="oralidade-text-grid">
                {oralidadeTexts.map((item) => (
                  <button type="button" key={item.id} className={`oralidade-text-card ${selectedReading === item.id ? "selected" : ""}`} onClick={() => setSelectedReading(item.id)}>
                    <span className="oralidade-card-number">{item.id}</span>
                    <strong>{item.title}</strong>
                    <small>{item.focus}</small>
                    {item.featured && <em>Texto principal</em>}
                  </button>
                ))}
              </div>
              {oralidadeTexts.filter((item) => item.id === selectedReading).map((item) => (
                <article className="reading-panel" key={item.id}>
                  <div className="reading-panel-heading"><div><span className="eyebrow">TEXTO {item.id} · {item.focus.toUpperCase()}</span><h3>{item.title}</h3></div><span className="reading-label">LEITURA EM VOZ ALTA</span></div>
                  <p>{item.content}</p>
                </article>
              ))}
            </section>

            <section className="oralidade-block">
              <div className="section-heading"><div><span className="eyebrow">PRECISÃO E AGILIDADE</span><h3>Trava-línguas</h3></div><span className="section-count">V — XIII</span></div>
              <p className="oralidade-note">Comece devagar, priorizando a clareza. Aumente o ritmo somente quando a articulação estiver confortável.</p>
              <div className="tongue-twister-list">
                {tongueTwisters.map((group) => (
                  <article className="tongue-twister-group" key={group.id}>
                    <div className="tongue-group-heading"><div><span>{group.id}</span><strong>{group.title}</strong></div><small>{group.focus}</small></div>
                    <ol>{group.items.map((phrase, index) => <li key={index}>{phrase}</li>)}</ol>
                  </article>
                ))}
              </div>
            </section>

            <section className="oralidade-block practice-guidance">
              <span className="eyebrow">PROPOSTA DE PRÁTICA</span>
              <h3>Três passagens, três atenções.</h3>
              <div className="practice-steps">
                <div><span>01</span><strong>Leitura natural</strong><p>Leia uma vez, sem interromper o fluxo da frase.</p></div>
                <div><span>02</span><strong>Leitura articulada</strong><p>Repita mais devagar, observando os sons e as pausas.</p></div>
                <div><span>03</span><strong>Ritmo habitual</strong><p>Retome seu ritmo de fala, mantendo a clareza sem forçar a pronúncia.</p></div>
              </div>
            </section>

            <section className="collection-section oralidade-library">
              <div className="section-heading"><div><span className="eyebrow">ARQUIVOS E REFERÊNCIAS</span><h3>Biblioteca de Oralidades</h3></div><button className="add-button" onClick={() => { openUpload(); setArea("oralidades"); }}><Plus size={17} /> Adicionar material</button></div>
              {materials.filter((material) => material.area === "oralidades").length === 0 ? (
                <div className="empty-library"><div className="empty-icon"><Library size={25} strokeWidth={1.4} /></div><h4>Sua biblioteca de oralidades começa aqui.</h4><p>Adicione gravações, textos de apoio, referências e outros materiais.</p><span>NENHUM ARQUIVO ADICIONADO</span></div>
              ) : (
                <div className="materials-list">{materials.filter((material) => material.area === "oralidades").map((material) => (
                  <div className="material-row" key={material.id}><div className={`material-icon ${material.area}`}>{material.file_type === "pdf" ? <FileText size={22} /> : <File size={22} />}</div><div className="material-info"><strong>{material.title}</strong><span>{material.file_name}</span>{material.description && <p>{material.description}</p>}</div><button className="material-action" onClick={() => openMaterial(material)} title="Abrir documento" aria-label="Abrir documento"><Download size={17} /></button><button className="material-action delete-action" onClick={() => deleteMaterial(material)} title="Excluir documento" aria-label="Excluir documento"><Trash2 size={17} /></button></div>
                ))}</div>
              )}
            </section>
          </section>
        ) : (
          <>
        <section className="welcome">
          <div className="welcome-text">
            <span className="eyebrow">UM PROJETO DE LINGUAGEM</span>
            <h2>Para ressuscitar<br />a <em>língua.</em></h2>
            <p>
              Um exercício de consciência e aprimoramento da palavra.
              Quatro caminhos, uma mesma matéria: a linguagem.
            </p>
          </div>
          <div className="welcome-mark">
            <span>言</span>
            <small>PALAVRA<br />LINGUAGEM<br />EXPRESSÃO</small>
          </div>
        </section>

        <section className="areas-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">OS QUATRO EIXOS</span>
              <h3>Áreas de estudo</h3>
            </div>
            <span className="section-count">04 ÁREAS</span>
          </div>

          
<div className="areas-grid">
  {areas.map((areaItem) => {
    const Icon = areaItem.icon;

    return (
      <a
        href={
          areaItem.color === "oralidades"
            ? "#oralidades"
            : `#${areaItem.color}`
        }
        onClick={(event) => {
          if (areaItem.color === "oralidades") {
            event.preventDefault();
            setCurrentPage("oralidades");
            window.scrollTo({ top: 0, behavior: "smooth" });
          } else if (areaItem.color === "poesia") {
            event.preventDefault();
            setCurrentPage("poesia");
            window.scrollTo({ top: 0, behavior: "smooth" });
          } else if (areaItem.color === "grafia") {
            event.preventDefault();
            setCurrentPage("grafia");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
        className={`area-card ${areaItem.color}`}
        id={areaItem.color}
        key={areaItem.name}
      >
        <div className="area-card-top">
          <span className="area-number">{areaItem.number}</span>
          <Icon size={23} strokeWidth={1.5} />
        </div>

        <div className="area-card-content">
          <h4>{areaItem.name}</h4>
          <p>{areaItem.description}</p>
        </div>

        <div className="area-card-bottom">
          <span>{areaItem.detail}</span>
          <ArrowUpRight size={19} />
        </div>
      </a>
    );
  })}
</div>

        </section>

        <section className="collection-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">BIBLIOTECA PESSOAL</span>
              <h3>Seu acervo</h3>
            </div>
            <button className="add-button" onClick={openUpload}>
              <Plus size={17} /> Adicionar material
            </button>
          </div>

          {uploadMessage && <p className="upload-success">{uploadMessage}</p>}

          {loadingMaterials ? (
            <div className="empty-library">
              <p>Carregando seu acervo...</p>
            </div>
          ) : materials.length === 0 ? (
            <div className="empty-library">
              <div className="empty-icon"><Library size={25} strokeWidth={1.4} /></div>
              <h4>Uma biblioteca em construção.</h4>
              <p>
                Seus poemas, coletâneas, textos e materiais de estudo
                encontrarão seu lugar aqui.
              </p>
              <span>O ACERVO AINDA ESTÁ VAZIO</span>
            </div>
          ) : (
            <div className="materials-list">
              {materials.map((material) => (
                <div className="material-row" key={material.id}>
                  <div className={`material-icon ${material.area}`}>
                    {material.file_type === "pdf" ? <FileText size={22} /> : <File size={22} />}
                  </div>
                  <div className="material-info">
                    <strong>{material.title}</strong>
                    <span>
                      {material.area.toUpperCase()} · {material.file_name}
                    </span>
                    {material.description && <p>{material.description}</p>}
                  </div>
                  <button
                    className="material-action"
                    onClick={() => openMaterial(material)}
                    title="Abrir documento"
                    aria-label="Abrir documento"
                  >
                    <Download size={17} />
                  </button>
                  <button
                    className="material-action delete-action"
                    onClick={() => deleteMaterial(material)}
                    title="Excluir documento"
                    aria-label="Excluir documento"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="footer">
          <span>PARA RESSUSCITAR A LÍNGUA.</span>
          <span>ORALIDADES · POESIA · PROSA · GRAFIA</span>
        </footer>
          </>
        )}
      </main>

      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="upload-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="eyebrow">BIBLIOTECA PESSOAL</span>
                <h3>Adicionar material</h3>
              </div>
              <button className="modal-close" onClick={() => setShowUpload(false)} aria-label="Fechar">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpload}>
              <label htmlFor="material-title">Título do material</label>
              <input
                id="material-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Coletânea de poesia brasileira"
                required
              />

              <label htmlFor="material-area">Área</label>
              <select
                id="material-area"
                value={area}
                onChange={(e) => setArea(e.target.value as Area)}
              >
                <option value="oralidades">Oralidades</option>
                <option value="poesia">Poesia</option>
                <option value="prosa">Prosa</option>
              </select>

              <label htmlFor="material-description">Descrição (opcional)</label>
              <textarea
                id="material-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Escreva uma breve descrição..."
                rows={3}
              />

              <label>Arquivo</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="file-input"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />

              <button
                type="button"
                className="file-picker"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud size={23} />
                <strong>{selectedFile ? selectedFile.name : "Selecionar arquivo"}</strong>
                <span>PDF, DOCX ou TXT · Até 20 MB</span>
              </button>

              {uploadError && <p className="auth-error">{uploadError}</p>}

              <button className="auth-submit" type="submit" disabled={uploading}>
                <Plus size={17} />
                {uploading ? "Enviando arquivo..." : "Salvar no acervo"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
