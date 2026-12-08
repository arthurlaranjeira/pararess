
import { useEffect, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Feather,
  Search,
  X,
  Pencil,
  Save,
  Check,
  Plus,
  Trash2,
  BookMarked,
  ArrowLeft,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./Poesia.css";

type Collection = {
  id: string;
  title: string;
  created_at?: string;
};

type PoetryBook = {
  id: string;
  collection_id: string;
  title: string;
};

type Author = {
  id: string;
  name: string;
};

type Poem = {
  id: string;
  book_id: string;
  author_id: string | null;
  title: string | null;
  content: string;
  section_label: string | null;
  position: number;
};

type PersonalCategory = "poema" | "exercicio" | "rascunho";

type PersonalPoem = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: PersonalCategory;
  created_at: string;
  updated_at: string;
};

type PersonalFilter = "todos" | PersonalCategory;

const COLLECTION_TITLE = "Coletânea Poética 001";

const BOOK_ORDER = [
  "A Educação pela Pedra",
  "A Rosa do Povo",
  "Mensagem",
  "Haicais",
  "Formas do Nada",
];

const CATEGORY_LABELS: Record<PersonalCategory, string> = {
  poema: "Meus poemas",
  exercicio: "Exercícios",
  rascunho: "Rascunhos",
};

export default function Poesia() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [books, setBooks] = useState<PoetryBook[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [poems, setPoems] = useState<Poem[]>([]);

  const [expandedCollections, setExpandedCollections] = useState<string[]>([]);
  const [expandedBooks, setExpandedBooks] = useState<string[]>([]);
  const [selectedPoem, setSelectedPoem] = useState<Poem | null>(null);

  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  // Caderno pessoal
  const [activeSection, setActiveSection] = useState<"biblioteca" | "caderno">(
    "biblioteca"
  );
  const [personalPoems, setPersonalPoems] = useState<PersonalPoem[]>([]);
  const [personalLoading, setPersonalLoading] = useState(false);
  const [personalError, setPersonalError] = useState("");
  const [personalFilter, setPersonalFilter] =
    useState<PersonalFilter>("todos");

  const [selectedPersonalPoem, setSelectedPersonalPoem] =
    useState<PersonalPoem | null>(null);
  const [personalTitle, setPersonalTitle] = useState("");
  const [personalContent, setPersonalContent] = useState("");
  const [personalCategory, setPersonalCategory] =
    useState<PersonalCategory>("poema");
  const [personalEditorOpen, setPersonalEditorOpen] = useState(false);
  const [personalSaving, setPersonalSaving] = useState(false);
  const [personalMessage, setPersonalMessage] = useState("");

  useEffect(() => {
    async function loadLibrary() {
      setLoading(true);
      setError("");

      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError) throw userError;
        if (!userData.user) {
          throw new Error("Você precisa estar conectado.");
        }

        const userId = userData.user.id;

        const [collectionResult, bookResult, authorResult, poemResult] =
          await Promise.all([
            supabase
              .from("poetry_collections")
              .select("id, title, created_at")
              .eq("user_id", userId)
              .ilike("title", COLLECTION_TITLE)
              .order("created_at", { ascending: true }),

            supabase
              .from("poetry_books")
              .select("id, collection_id, title")
              .eq("user_id", userId)
              .order("created_at", { ascending: true }),

            supabase
              .from("poetry_authors")
              .select("id, name")
              .eq("user_id", userId)
              .order("name"),

            supabase
              .from("poems")
              .select(
                "id, book_id, author_id, title, content, section_label, position"
              )
              .eq("user_id", userId)
              .order("position", { ascending: true }),
          ]);

        const problem =
          collectionResult.error ||
          bookResult.error ||
          authorResult.error ||
          poemResult.error;

        if (problem) throw problem;

        const loadedCollections = collectionResult.data ?? [];
        const loadedBooks = bookResult.data ?? [];
        const loadedAuthors = authorResult.data ?? [];
        const loadedPoems = poemResult.data ?? [];

        if (loadedCollections.length === 0) {
          throw new Error(
            "Não encontrei a Coletânea Poética 001 na sua conta."
          );
        }

        const collectionWithCounts = loadedCollections.map((collection) => {
          const collectionBooks = loadedBooks.filter(
            (book) => book.collection_id === collection.id
          );

          return {
            collection,
            bookCount: collectionBooks.length,
          };
        });

        collectionWithCounts.sort((a, b) => b.bookCount - a.bookCount);

        const mainCollection = collectionWithCounts[0].collection;

        const uniqueCollection = {
          ...mainCollection,
          title: COLLECTION_TITLE,
        };

        const mainBooks = loadedBooks.filter(
          (book) => book.collection_id === mainCollection.id
        );

        const groupedBooks = BOOK_ORDER.map((title) => {
          return loadedBooks.filter(
            (book) =>
              book.title.trim().toLocaleLowerCase("pt-BR") ===
                title.toLocaleLowerCase("pt-BR") &&
              (
                book.collection_id === mainCollection.id ||
                loadedCollections.some(
                  (collection) =>
                    collection.id === book.collection_id &&
                    collection.title
                      .toLocaleLowerCase("pt-BR")
                      .includes("coletânea poética 001")
                )
              )
          );
        });

        const finalBooks: PoetryBook[] = [];
        const seenTitles = new Set<string>();

        for (const title of BOOK_ORDER) {
          const candidates = groupedBooks[BOOK_ORDER.indexOf(title)];

          if (candidates.length === 0) continue;

          const mainBook =
            candidates.find(
              (book) => book.collection_id === mainCollection.id
            ) ?? candidates[0];

          const normalizedTitle = title.toLocaleLowerCase("pt-BR");

          if (!seenTitles.has(normalizedTitle)) {
            finalBooks.push(mainBook);
            seenTitles.add(normalizedTitle);
          }
        }

        for (const book of mainBooks) {
          const normalizedTitle = book.title
            .trim()
            .toLocaleLowerCase("pt-BR");

          if (!seenTitles.has(normalizedTitle)) {
            finalBooks.push(book);
            seenTitles.add(normalizedTitle);
          }
        }

        const validBookIds = new Set(
          groupedBooks.flat().map((book) => book.id)
        );

        for (const book of mainBooks) {
          validBookIds.add(book.id);
        }

        const mainPoems = loadedPoems.filter((poem) =>
          validBookIds.has(poem.book_id)
        );

        setCollections([uniqueCollection]);
        setBooks(finalBooks);
        setAuthors(loadedAuthors);
        setPoems(mainPoems);
        setExpandedCollections([mainCollection.id]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar a biblioteca."
        );
      } finally {
        setLoading(false);
      }
    }

    loadLibrary();
  }, []);

  async function loadPersonalPoems() {
    setPersonalLoading(true);
    setPersonalError("");

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;
      if (!userData.user) {
        throw new Error("Você precisa estar conectado.");
      }

      const { data, error: queryError } = await supabase
        .from("my_poems")
        .select("id, user_id, title, content, category, created_at, updated_at")
        .eq("user_id", userData.user.id)
        .order("updated_at", { ascending: false });

      if (queryError) throw queryError;

      setPersonalPoems((data ?? []) as PersonalPoem[]);
    } catch (err) {
      setPersonalError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar o Caderno."
      );
    } finally {
      setPersonalLoading(false);
    }
  }

  useEffect(() => {
    if (activeSection === "caderno") {
      loadPersonalPoems();
    }
  }, [activeSection]);

  function getAuthorName(authorId: string | null) {
    if (!authorId) return "Autor não identificado";

    return (
      authors.find((author) => author.id === authorId)?.name ??
      "Autor não identificado"
    );
  }

  function getBookPoems(bookId: string) {
    return poems
      .filter((poem) => poem.book_id === bookId)
      .sort((a, b) => a.position - b.position);
  }

  function matchesSearch(poem: Poem) {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    if (!term) return true;

    return [
      poem.title ?? "",
      poem.content,
      poem.section_label ?? "",
      getAuthorName(poem.author_id),
    ].some((value) => value.toLocaleLowerCase("pt-BR").includes(term));
  }

  function toggleCollection(id: string) {
    setExpandedCollections((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function toggleBook(id: string) {
    setExpandedBooks((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function openPoem(poem: Poem) {
    setSelectedPoem(poem);
    setDraft(poem.content ?? "");
    setEditing(false);
    setSaveMessage("");
  }

  function cancelEditing() {
    setDraft(selectedPoem?.content ?? "");
    setEditing(false);
    setSaveMessage("");
  }

  async function savePoem() {
    if (!selectedPoem) return;

    setSaving(true);
    setSaveMessage("");

    const { error: updateError } = await supabase
      .from("poems")
      .update({ content: draft })
      .eq("id", selectedPoem.id);

    if (updateError) {
      setSaveMessage("Não foi possível salvar: " + updateError.message);
      setSaving(false);
      return;
    }

    const updatedPoem = {
      ...selectedPoem,
      content: draft,
    };

    setPoems((current) =>
      current.map((poem) =>
        poem.id === selectedPoem.id ? updatedPoem : poem
      )
    );

    setSelectedPoem(updatedPoem);
    setEditing(false);
    setSaveMessage("Texto salvo na biblioteca.");
    setSaving(false);
  }

  function startNewPersonalPoem(category: PersonalCategory) {
    setSelectedPersonalPoem(null);
    setPersonalTitle("");
    setPersonalContent("");
    setPersonalCategory(category);
    setPersonalMessage("");
    setPersonalEditorOpen(true);
  }

  function openPersonalPoem(poem: PersonalPoem) {
    setSelectedPersonalPoem(poem);
    setPersonalTitle(poem.title);
    setPersonalContent(poem.content);
    setPersonalCategory(poem.category);
    setPersonalMessage("");
    setPersonalEditorOpen(true);
  }

  function closePersonalEditor() {
    setPersonalEditorOpen(false);
    setSelectedPersonalPoem(null);
    setPersonalMessage("");
  }

  async function savePersonalPoem() {
    if (!personalTitle.trim()) {
      setPersonalMessage("Dê um título ao texto antes de salvar.");
      return;
    }

    setPersonalSaving(true);
    setPersonalMessage("");

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;
      if (!userData.user) {
        throw new Error("Você precisa estar conectado.");
      }

      if (selectedPersonalPoem) {
        const { data, error: updateError } = await supabase
          .from("my_poems")
          .update({
            title: personalTitle.trim(),
            content: personalContent,
            category: personalCategory,
            updated_at: new Date().toISOString(),
          })
          .eq("id", selectedPersonalPoem.id)
          .eq("user_id", userData.user.id)
          .select(
            "id, user_id, title, content, category, created_at, updated_at"
          )
          .single();

        if (updateError) throw updateError;

        const updated = data as PersonalPoem;

        setPersonalPoems((current) =>
          current.map((item) =>
            item.id === updated.id ? updated : item
          )
        );

        setSelectedPersonalPoem(updated);
        setPersonalMessage("Texto atualizado.");
      } else {
        const { data, error: insertError } = await supabase
          .from("my_poems")
          .insert({
            user_id: userData.user.id,
            title: personalTitle.trim(),
            content: personalContent,
            category: personalCategory,
          })
          .select(
            "id, user_id, title, content, category, created_at, updated_at"
          )
          .single();

        if (insertError) throw insertError;

        const inserted = data as PersonalPoem;

        setPersonalPoems((current) => [inserted, ...current]);
        setSelectedPersonalPoem(inserted);
        setPersonalMessage("Texto guardado no seu Caderno.");
      }
    } catch (err) {
      setPersonalMessage(
        err instanceof Error
          ? "Não foi possível salvar: " + err.message
          : "Não foi possível salvar o texto."
      );
    } finally {
      setPersonalSaving(false);
    }
  }

  async function deletePersonalPoem() {
    if (!selectedPersonalPoem) return;

    const confirmed = window.confirm(
      `Excluir "${selectedPersonalPoem.title}"? Essa ação não poderá ser desfeita.`
    );

    if (!confirmed) return;

    setPersonalSaving(true);
    setPersonalMessage("");

    const { error: deleteError } = await supabase
      .from("my_poems")
      .delete()
      .eq("id", selectedPersonalPoem.id);

    if (deleteError) {
      setPersonalMessage("Não foi possível excluir: " + deleteError.message);
      setPersonalSaving(false);
      return;
    }

    setPersonalPoems((current) =>
      current.filter((item) => item.id !== selectedPersonalPoem.id)
    );

    closePersonalEditor();
    setPersonalSaving(false);
  }

  const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");

  const filteredPersonalPoems = personalPoems.filter((poem) =>
    personalFilter === "todos" ? true : poem.category === personalFilter
  );

  function formatDate(date: string) {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date(date));
  }

  return (
    <section className="poesia-page">
      <header className="poesia-intro">
        <span className="eyebrow">
          EIXO 02 · VERSO, RITMO E CRIAÇÃO
        </span>

        <h2>
          A palavra em <em>estado de poesia.</em>
        </h2>

        <p>
          Uma biblioteca de obras, autores e poemas — e um espaço para sua
          própria escrita.
        </p>
      </header>

      <nav className="poesia-main-tabs" aria-label="Seções de poesia">
        <button
          type="button"
          className={activeSection === "biblioteca" ? "active" : ""}
          onClick={() => {
            setActiveSection("biblioteca");
            setSelectedPersonalPoem(null);
            setPersonalEditorOpen(false);
          }}
        >
          <BookOpen size={17} />
          Biblioteca
        </button>

        <button
          type="button"
          className={activeSection === "caderno" ? "active" : ""}
          onClick={() => {
            setActiveSection("caderno");
            setSelectedPoem(null);
          }}
        >
          <Feather size={17} />
          Meu Caderno
        </button>
      </nav>

      {activeSection === "biblioteca" && (
        <>
          <section className="poesia-library">
            <div className="poesia-heading">
              <div>
                <span className="eyebrow">ACERVO LITERÁRIO</span>
                <h3>Biblioteca</h3>
              </div>

              <span className="poesia-count">01 COLETÂNEA</span>
            </div>

            <div className="poesia-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Buscar por poema, autor ou trecho..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              {search && (
                <button type="button" onClick={() => setSearch("")}>
                  <X size={17} />
                </button>
              )}
            </div>

            {loading ? (
              <p className="poesia-status">Carregando biblioteca...</p>
            ) : error ? (
              <p className="poesia-error">{error}</p>
            ) : (
              <div className="poesia-collections">
                {collections.map((collection) => {
                  const collectionBooks = books.filter(
                    (book) => book.collection_id === collection.id
                  );

                  const collectionOpen =
                    expandedCollections.includes(collection.id) ||
                    Boolean(normalizedSearch);

                  return (
                    <article className="poesia-collection" key={collection.id}>
                      <button
                        type="button"
                        className="poesia-collection-toggle"
                        onClick={() => toggleCollection(collection.id)}
                      >
                        {collectionOpen ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronRight size={18} />
                        )}

                        <BookOpen size={20} />

                        <strong>{COLLECTION_TITLE}</strong>

                        <span>{collectionBooks.length} livros</span>
                      </button>

                      {collectionOpen && (
                        <div className="poesia-books">
                          {collectionBooks.map((book, bookIndex) => {
                            const bookPoems = getBookPoems(book.id).filter(
                              matchesSearch
                            );

                            const bookOpen =
                              expandedBooks.includes(book.id) ||
                              Boolean(normalizedSearch);

                            return (
                              <article className="poesia-book" key={book.id}>
                                <button
                                  type="button"
                                  className={`poesia-book-button ${
                                    bookOpen ? "is-open" : ""
                                  }`}
                                  onClick={() => toggleBook(book.id)}
                                >
                                  {bookOpen ? (
                                    <ChevronDown size={16} />
                                  ) : (
                                    <ChevronRight size={16} />
                                  )}

                                  <span className="poesia-book-number">
                                    {String(bookIndex + 1).padStart(2, "0")}
                                  </span>

                                  <span className="poesia-book-title">
                                    {book.title}
                                  </span>

                                  <small>
                                    {bookPoems.length}{" "}
                                    {bookPoems.length === 1
                                      ? "poema"
                                      : "poemas"}
                                  </small>
                                </button>

                                {bookOpen && (
                                  <div className="poesia-poems">
                                    {bookPoems.length === 0 ? (
                                      <p className="poesia-book-empty">
                                        Nenhum poema encontrado neste livro.
                                      </p>
                                    ) : (
                                      bookPoems.map((poem) => (
                                        <button
                                          type="button"
                                          key={poem.id}
                                          className={`poesia-poem-button ${
                                            selectedPoem?.id === poem.id
                                              ? "selected"
                                              : ""
                                          }`}
                                          onClick={() => openPoem(poem)}
                                        >
                                          <Feather size={15} />

                                          <span>
                                            <strong>
                                              {poem.title ||
                                                poem.section_label ||
                                                "Poema sem título"}
                                            </strong>

                                            <small>
                                              {getAuthorName(poem.author_id)}
                                            </small>
                                          </span>
                                        </button>
                                      ))
                                    )}
                                  </div>
                                )}
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {selectedPoem && (
            <article className="poesia-reading">
              <div className="poesia-reading-top">
                <span className="eyebrow">
                  {editing ? "EDIÇÃO DO TEXTO" : "LEITURA"}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPoem(null);
                    setEditing(false);
                    setSaveMessage("");
                  }}
                  aria-label="Fechar leitura"
                >
                  <X size={18} />
                </button>
              </div>

              <h3>{selectedPoem.title || "Poema sem título"}</h3>

              <p className="poesia-reading-author">
                {getAuthorName(selectedPoem.author_id)}
              </p>

              {selectedPoem.section_label && (
                <span className="poesia-section-label">
                  {selectedPoem.section_label}
                </span>
              )}

              {editing ? (
                <div className="poesia-editor">
                  <p className="poesia-editor-instructions">
                    Escreva ou cole o poema. As quebras de linha e as estrofes
                    serão preservadas.
                  </p>

                  <textarea
                    className="poesia-editor-textarea"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Comece a escrever o poema..."
                    spellCheck={false}
                  />

                  <div className="poesia-editor-footer">
                    <span>{draft.length} caracteres</span>

                    <div>
                      <button
                        type="button"
                        className="poesia-cancel-button"
                        onClick={cancelEditing}
                        disabled={saving}
                      >
                        Cancelar
                      </button>

                      <button
                        type="button"
                        className="poesia-save-button"
                        onClick={savePoem}
                        disabled={saving}
                      >
                        <Save size={15} />
                        {saving ? "Salvando..." : "Salvar poema"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="poesia-reading-content">
                    {selectedPoem.content || (
                      <span className="poesia-empty-text">
                        Este poema ainda não foi escrito.
                        <br />
                        Clique em editar para inserir o texto.
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="poesia-edit-button"
                    onClick={() => {
                      setDraft(selectedPoem.content ?? "");
                      setEditing(true);
                      setSaveMessage("");
                    }}
                  >
                    <Pencil size={15} />
                    Editar texto
                  </button>
                </>
              )}

              {saveMessage && (
                <p
                  className={`poesia-save-message ${
                    saveMessage.startsWith("Não") ? "error" : "success"
                  }`}
                >
                  {saveMessage.startsWith("Não") ? null : <Check size={15} />}
                  {saveMessage}
                </p>
              )}
            </article>
          )}
        </>
      )}

      {activeSection === "caderno" && (
        <section className="personal-notebook">
          <header className="personal-notebook-header">
            <div>
              <span className="eyebrow">ESCRITA AUTORAL · PRIVADO</span>
              <h3>Meu Caderno</h3>
              <p>
                Um lugar para guardar poemas, experimentar formas e registrar
                o percurso da sua escrita.
              </p>
            </div>

            <div className="personal-notebook-mark">
              <Feather size={27} />
            </div>
          </header>

          <div className="personal-notebook-actions">
            <button
              type="button"
              onClick={() => startNewPersonalPoem("poema")}
            >
              <Plus size={17} />
              Novo poema
            </button>

            <button
              type="button"
              className="secondary"
              onClick={() => startNewPersonalPoem("exercicio")}
            >
              <Pencil size={16} />
              Novo exercício
            </button>
          </div>

          <div className="personal-filter-bar">
            {(
              ["todos", "poema", "exercicio", "rascunho"] as PersonalFilter[]
            ).map((filter) => (
              <button
                type="button"
                key={filter}
                className={personalFilter === filter ? "active" : ""}
                onClick={() => setPersonalFilter(filter)}
              >
                {filter === "todos"
                  ? "Todos"
                  : CATEGORY_LABELS[filter]}
              </button>
            ))}
          </div>

          {personalLoading ? (
            <p className="poesia-status">Abrindo seu Caderno...</p>
          ) : personalError ? (
            <p className="poesia-error">{personalError}</p>
          ) : filteredPersonalPoems.length === 0 ? (
            <div className="personal-empty">
              <BookMarked size={31} />
              <h4>O caderno começa com uma página em branco.</h4>
              <p>
                Seus textos aparecerão aqui. Você pode começar com um poema
                ou com um exercício de escrita.
              </p>
              <button
                type="button"
                onClick={() => startNewPersonalPoem("poema")}
              >
                <Plus size={16} />
                Escrever primeiro poema
              </button>
            </div>
          ) : (
            <div className="personal-poem-list">
              {filteredPersonalPoems.map((poem) => (
                <button
                  type="button"
                  className="personal-poem-card"
                  key={poem.id}
                  onClick={() => openPersonalPoem(poem)}
                >
                  <div className="personal-poem-card-top">
                    <span className={`personal-category ${poem.category}`}>
                      {CATEGORY_LABELS[poem.category]}
                    </span>
                    <span>{formatDate(poem.updated_at)}</span>
                  </div>

                  <h4>{poem.title}</h4>

                  <p>
                    {poem.content.trim()
                      ? poem.content.trim().slice(0, 150)
                      : "Texto ainda sem conteúdo."}
                    {poem.content.length > 150 ? "…" : ""}
                  </p>

                  <span className="personal-open-label">
                    Abrir texto <ChevronRight size={14} />
                  </span>
                </button>
              ))}
            </div>
          )}

          {personalEditorOpen && (
            <div className="personal-editor-panel">
              <div className="personal-editor-top">
                <button
                  type="button"
                  className="personal-back-button"
                  onClick={closePersonalEditor}
                >
                  <ArrowLeft size={16} />
                  Voltar ao Caderno
                </button>

                {selectedPersonalPoem && (
                  <button
                    type="button"
                    className="personal-delete-button"
                    onClick={deletePersonalPoem}
                    disabled={personalSaving}
                  >
                    <Trash2 size={15} />
                    Excluir
                  </button>
                )}
              </div>

              <span className="eyebrow">
                {selectedPersonalPoem ? "EDIÇÃO" : "NOVA PÁGINA"}
              </span>

              <input
                className="personal-title-input"
                type="text"
                value={personalTitle}
                onChange={(event) => setPersonalTitle(event.target.value)}
                placeholder="Título do texto"
                maxLength={180}
              />

              <label className="personal-field-label" htmlFor="personal-category">
                Tipo de texto
              </label>

              <select
                id="personal-category"
                className="personal-category-select"
                value={personalCategory}
                onChange={(event) =>
                  setPersonalCategory(event.target.value as PersonalCategory)
                }
              >
                <option value="poema">Poema</option>
                <option value="exercicio">Exercício</option>
                <option value="rascunho">Rascunho</option>
              </select>

              <label className="personal-field-label" htmlFor="personal-content">
                Texto
              </label>

              <textarea
                id="personal-content"
                className="personal-content-input"
                value={personalContent}
                onChange={(event) => setPersonalContent(event.target.value)}
                placeholder="Escreva aqui. Preserve os versos, as estrofes, os espaços e as pausas."
                spellCheck={false}
              />

              <div className="personal-editor-footer">
                <span>{personalContent.length} caracteres</span>

                <button
                  type="button"
                  onClick={savePersonalPoem}
                  disabled={personalSaving}
                >
                  <Save size={16} />
                  {personalSaving ? "Salvando..." : "Salvar no Caderno"}
                </button>
              </div>

              {personalMessage && (
                <p
                  className={`personal-message ${
                    personalMessage.startsWith("Não") ||
                    personalMessage.startsWith("Dê")
                      ? "error"
                      : "success"
                  }`}
                >
                  {personalMessage.startsWith("Não") ||
                  personalMessage.startsWith("Dê") ? null : (
                    <Check size={15} />
                  )}
                  {personalMessage}
                </p>
              )}
            </div>
          )}

          <p className="personal-privacy-note">
            <BookMarked size={14} />
            Este caderno é privado e está vinculado à sua conta.
          </p>
        </section>
      )}
    </section>
  );
}
