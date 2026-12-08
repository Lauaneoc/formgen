import { useMemo, useState } from 'react';
import {
  BookOpen,
  Braces,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  FileArchive,
  FileCode2,
  Monitor,
  Package,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Smartphone,
  Terminal,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  applyAssistanceSuggestions,
  detectAssistanceGaps,
  type AssistanceSuggestion,
} from '../../src/ai/form-assistance.js';
import { serializeFormDefinition } from '../../src/compiler/serialize-form.js';
import { requestAiAssistance } from './ai-assistance';
import { compileDsl } from './compile-dsl';
import { DslEditor } from './components/DslEditor';
import { PreviewForm } from './components/PreviewForm';
import { examples } from './examples';
import { requestReactArchive } from './react-download';

type ViewMode = 'preview' | 'json';
type DeviceMode = 'desktop' | 'mobile';
type AiState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; suggestions: AssistanceSuggestion[] };

export default function App() {
  const [selectedExample, setSelectedExample] = useState(examples[0].id);
  const [source, setSource] = useState(examples[0].source);
  const [view, setView] = useState<ViewMode>('preview');
  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [aiState, setAiState] = useState<AiState>({ status: 'idle' });
  const [selectedSuggestionKeys, setSelectedSuggestionKeys] = useState<Set<string>>(new Set());
  const [isDownloadingReact, setIsDownloadingReact] = useState(false);
  const result = useMemo(() => compileDsl(source), [source]);
  const assistanceGaps = result.ok ? detectAssistanceGaps(result.definition) : [];
  const gapsByKey = new Map(assistanceGaps.map((gap) => [gap.key, gap]));

  function updateSource(nextSource: string) {
    setSource(nextSource);
    setAiState({ status: 'idle' });
    setSelectedSuggestionKeys(new Set());
  }

  function loadExample(id: string) {
    const example = examples.find((candidate) => candidate.id === id);
    if (!example) return;
    setSelectedExample(id);
    updateSource(example.source);
  }

  async function suggestWithAi() {
    if (!result.ok || assistanceGaps.length === 0) return;
    setAiState({ status: 'loading' });

    try {
      const suggestions = await requestAiAssistance(result.definition);
      setSelectedSuggestionKeys(new Set(suggestions.map((suggestion) => suggestion.key)));
      setAiState({ status: 'ready', suggestions });
    } catch (error) {
      setAiState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível consultar a IA.',
      });
    }
  }

  function toggleSuggestion(key: string) {
    setSelectedSuggestionKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function applySelectedSuggestions() {
    if (!result.ok || aiState.status !== 'ready') return;
    const selected = aiState.suggestions.filter((suggestion) =>
      selectedSuggestionKeys.has(suggestion.key),
    );
    const assisted = applyAssistanceSuggestions(result.definition, selected);
    updateSource(serializeFormDefinition(assisted));
  }

  function downloadJson() {
    if (!result.ok) return;
    const blob = new Blob([`${JSON.stringify(result.definition, null, 2)}\n`], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${result.definition.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function downloadReact() {
    if (!result.ok || isDownloadingReact) return;
    setIsDownloadingReact(true);

    try {
      const blob = await requestReactArchive(result.definition);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = result.definition.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      link.href = url;
      link.download = `${slug || 'formulario'}-react.zip`;
      link.click();
      globalThis.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      globalThis.alert(error instanceof Error ? error.message : 'Não foi possível gerar o ZIP.');
    } finally {
      setIsDownloadingReact(false);
    }
  }

  return (
    <div className="docs-site min-h-screen bg-[#f7f8f6] font-sans text-[#202522] [letter-spacing:0] [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-[#e6a147] [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-[#e6a147]">
      <a
        className="skip-link fixed top-2 left-2 z-50 -translate-y-[160%] rounded bg-[#173d32] px-3 py-2 text-white focus:translate-y-0"
        href="#conteudo"
      >
        Ir para o conteúdo
      </a>

      <header className="site-header sticky top-0 z-20 flex h-[62px] items-center justify-between gap-6 border-b border-[#101713] bg-[#1f2925] px-7 text-[#f8faf8] max-md:h-[58px] max-md:px-3.5">
        <a
          className="brand inline-flex items-center gap-2.5 text-[17px] font-bold no-underline"
          href="#inicio"
          aria-label="FormGen - início"
        >
          <span
            className="brand-mark grid size-[34px] place-items-center rounded-md bg-[#72d5b8] text-[#10211c]"
            aria-hidden="true"
          >
            <Braces size={21} />
          </span>
          <span>FormGen</span>
          <small className="border-l border-[#52605a] pl-2.5 text-xs font-medium text-[#aebbb5] max-md:hidden">
            Documentação
          </small>
        </a>
        <nav className="site-header-nav flex items-center gap-1.5" aria-label="Links externos">
          <a
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded px-2.5 py-1.5 text-[13px] font-semibold text-[#e8eeeb] no-underline hover:bg-[#34423c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#e6a147] max-md:size-[34px] max-md:justify-center max-md:p-0 max-[460px]:hidden"
            href="https://www.npmjs.com/package/@lauanedev/formgen"
            target="_blank"
            rel="noreferrer"
          >
            <Package size={17} aria-hidden="true" />
            <span className="max-md:sr-only">npm</span>
          </a>
          <a
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded px-2.5 py-1.5 text-[13px] font-semibold text-[#e8eeeb] no-underline hover:bg-[#34423c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#e6a147] max-md:size-[34px] max-md:justify-center max-md:p-0"
            href="https://github.com/Lauaneoc/formgen"
            target="_blank"
            rel="noreferrer"
          >
            <Code2 size={17} aria-hidden="true" />
            <span className="max-md:sr-only">GitHub</span>
          </a>
        </nav>
      </header>

      <div className="docs-layout mx-auto grid max-w-[1580px] grid-cols-[224px_minmax(0,1fr)] max-lg:grid-cols-[190px_minmax(0,1fr)] max-md:block">
        <aside
          className="docs-sidebar sticky top-[62px] flex h-[calc(100vh-62px)] flex-col justify-between border-r border-[#d8ddd9] bg-[#f1f3f0] px-[22px] pt-[30px] pb-6 max-lg:px-3.5 max-md:static max-md:block max-md:h-auto max-md:overflow-x-auto max-md:border-r-0 max-md:border-b max-md:px-3.5 max-md:py-2.5"
          aria-label="Navegação da documentação"
        >
          <nav className="grid gap-0.5 max-md:flex">
            <p className="mt-0 mb-1.5 px-2.5 text-[10px] font-bold text-[#626b66] uppercase max-md:hidden">
              Introdução
            </p>
            <a
              className="rounded px-2.5 py-2 text-[13px] text-[#414a45] no-underline hover:bg-[#e2ebe6] hover:text-[#135e4c] max-md:shrink-0 max-md:whitespace-nowrap"
              href="#inicio"
            >
              Visão geral
            </a>
            <a
              className="rounded px-2.5 py-2 text-[13px] text-[#414a45] no-underline hover:bg-[#e2ebe6] hover:text-[#135e4c] max-md:shrink-0 max-md:whitespace-nowrap"
              href="#inicio-rapido"
            >
              Início rápido
            </a>
            <p className="mt-[22px] mb-1.5 px-2.5 text-[10px] font-bold text-[#626b66] uppercase max-md:hidden">
              Referência
            </p>
            <a
              className="rounded px-2.5 py-2 text-[13px] text-[#414a45] no-underline hover:bg-[#e2ebe6] hover:text-[#135e4c] max-md:shrink-0 max-md:whitespace-nowrap"
              href="#playground"
            >
              Playground
            </a>
            <a
              className="rounded px-2.5 py-2 text-[13px] text-[#414a45] no-underline hover:bg-[#e2ebe6] hover:text-[#135e4c] max-md:shrink-0 max-md:whitespace-nowrap"
              href="#dsl"
            >
              Sintaxe da DSL
            </a>
            <a
              className="rounded px-2.5 py-2 text-[13px] text-[#414a45] no-underline hover:bg-[#e2ebe6] hover:text-[#135e4c] max-md:shrink-0 max-md:whitespace-nowrap"
              href="#acessibilidade"
            >
              Acessibilidade
            </a>
            <a
              className="rounded px-2.5 py-2 text-[13px] text-[#414a45] no-underline hover:bg-[#e2ebe6] hover:text-[#135e4c] max-md:shrink-0 max-md:whitespace-nowrap"
              href="#ia"
            >
              Assistência de IA
            </a>
            <a
              className="rounded px-2.5 py-2 text-[13px] text-[#414a45] no-underline hover:bg-[#e2ebe6] hover:text-[#135e4c] max-md:shrink-0 max-md:whitespace-nowrap"
              href="#arquivos-gerados"
            >
              Arquivos gerados
            </a>
          </nav>
          <div className="sidebar-version flex items-center justify-between border-t border-[#d5dad6] pt-4 text-[11px] text-[#626a66] max-md:hidden">
            <span>Versão atual</span>
            <strong className="font-mono text-[#35413b]">0.1.1</strong>
          </div>
        </aside>

        <main id="conteudo" className="docs-content min-w-0 bg-white">
          <section
            id="inicio"
            className="docs-intro mx-auto flex min-h-[470px] max-w-[1140px] flex-col items-start justify-center border-b border-[#e1e4e2] px-12 py-[72px] max-md:min-h-[430px] max-md:px-5 max-md:py-[54px]"
            aria-labelledby="intro-title"
          >
            <div className="section-label mb-[18px] inline-flex items-center gap-2 text-xs font-bold text-[#176d59] uppercase">
              <BookOpen size={16} aria-hidden="true" />
              Documentação oficial
            </div>
            <h1
              id="intro-title"
              className="m-0 text-[clamp(42px,6vw,64px)] leading-none font-bold text-[#16221d] max-md:text-[43px]"
            >
              FormGen
            </h1>
            <p className="intro-lead my-[22px] max-w-[720px] text-[19px] leading-[1.65] text-[#4f5b55] max-md:text-[17px]">
              Gere formulários React acessíveis a partir de uma DSL declarativa em português.
              Escreva a estrutura, valide em tempo real e leve os componentes para o seu projeto.
            </p>
            <div
              className="install-command flex min-h-12 w-full max-w-[570px] items-center gap-3 overflow-auto rounded-[5px] border border-[#111713] bg-[#202823] px-3.5 py-2.5 text-[#dcebe4] [&_svg]:shrink-0 [&_svg]:text-[#72d5b8]"
              aria-label="Comando de instalação"
            >
              <Terminal size={18} aria-hidden="true" />
              <code className="font-mono text-[13px] whitespace-nowrap">
                npm install --save-dev @lauanedev/formgen
              </code>
            </div>
            <div className="intro-links mt-6 flex items-center gap-[18px] max-[460px]:flex-col max-[460px]:items-start">
              <a
                className="primary-link rounded-[5px] border border-[#105443] bg-[#176b58] px-3.5 py-2.5 text-[13px] font-bold text-white no-underline hover:underline"
                href="#playground"
              >
                Abrir playground
              </a>
              <a
                className="text-[13px] font-bold text-[#176b58] no-underline hover:underline"
                href="#inicio-rapido"
              >
                Ver instalação
              </a>
            </div>
          </section>

          <section
            id="inicio-rapido"
            className="docs-section mx-auto max-w-[1140px] border-b border-[#e1e4e2] px-12 py-[72px] max-md:px-5 max-md:py-[54px]"
            aria-labelledby="quick-title"
          >
            <div className="section-heading mb-[34px] grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 max-md:grid-cols-[30px_minmax(0,1fr)] max-md:gap-2">
              <span className="pt-1 font-mono text-xs font-bold text-[#1b7460]">01</span>
              <div>
                <h2
                  id="quick-title"
                  className="m-0 text-[28px] leading-tight font-bold text-[#1d2924] max-md:text-2xl"
                >
                  Início rápido
                </h2>
                <p className="mt-2 mb-0 text-[15px] leading-relaxed text-[#68716c]">
                  Instale a CLI, crie uma especificação e gere os arquivos no projeto React.
                </p>
              </div>
            </div>
            <ol className="steps-list m-0 list-none p-0 [counter-reset:step]">
              <li className="relative grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 pb-7 [counter-increment:step] before:grid before:size-7 before:place-items-center before:rounded-full before:border before:border-[#b8d6ca] before:bg-[#e8f3ee] before:text-[11px] before:font-bold before:text-[#155d4c] before:content-[counter(step)] after:absolute after:top-[30px] after:bottom-px after:left-[13px] after:w-px after:bg-[#d7ded9] after:content-['']">
                <div>
                  <strong className="text-sm text-[#303a35]">
                    Instale o pacote e as dependências de execução
                  </strong>
                  <pre
                    className="mt-3 overflow-auto rounded-[5px] border border-[#111713] bg-[#202823] px-[18px] py-4 font-mono text-xs leading-[1.7] text-[#dcebe4]"
                    tabIndex={0}
                  >
                    <code>{`npm install --save-dev @lauanedev/formgen
npm install react-hook-form @hookform/resolvers zod`}</code>
                  </pre>
                </div>
              </li>
              <li className="relative grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 pb-7 [counter-increment:step] before:grid before:size-7 before:place-items-center before:rounded-full before:border before:border-[#b8d6ca] before:bg-[#e8f3ee] before:text-[11px] before:font-bold before:text-[#155d4c] before:content-[counter(step)] after:absolute after:top-[30px] after:bottom-px after:left-[13px] after:w-px after:bg-[#d7ded9] after:content-['']">
                <div>
                  <strong className="text-sm text-[#303a35]">
                    Crie um arquivo, por exemplo forms/cadastro.form
                  </strong>
                  <pre
                    className="mt-3 overflow-auto rounded-[5px] border border-[#111713] bg-[#202823] px-[18px] py-4 font-mono text-xs leading-[1.7] text-[#dcebe4]"
                    tabIndex={0}
                  >
                    <code>{`formulario "Cadastro"

campo email {
  rotulo "E-mail"
  tipo email
  obrigatorio verdadeiro
}

botao { texto "Cadastrar" }`}</code>
                  </pre>
                </div>
              </li>
              <li className="relative grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 pb-7 [counter-increment:step] before:grid before:size-7 before:place-items-center before:rounded-full before:border before:border-[#b8d6ca] before:bg-[#e8f3ee] before:text-[11px] before:font-bold before:text-[#155d4c] before:content-[counter(step)]">
                <div>
                  <strong className="text-sm text-[#303a35]">
                    Gere o formulário no diretório desejado
                  </strong>
                  <pre
                    className="mt-3 overflow-auto rounded-[5px] border border-[#111713] bg-[#202823] px-[18px] py-4 font-mono text-xs leading-[1.7] text-[#dcebe4]"
                    tabIndex={0}
                  >
                    <code>
                      npx formgen generate forms/cadastro.form --output src/forms --runtime-only
                    </code>
                  </pre>
                </div>
              </li>
            </ol>
          </section>

          <section
            id="playground"
            className="docs-section playground-section mx-auto max-w-[1380px] border-b border-[#e1e4e2] px-7 py-[72px] max-md:px-3 max-md:py-[54px]"
            aria-labelledby="playground-title"
          >
            <div className="section-heading mb-[34px] grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 max-md:grid-cols-[30px_minmax(0,1fr)] max-md:gap-2">
              <span className="pt-1 font-mono text-xs font-bold text-[#1b7460]">02</span>
              <div>
                <h2
                  id="playground-title"
                  className="m-0 text-[28px] leading-tight font-bold text-[#1d2924] max-md:text-2xl"
                >
                  Playground
                </h2>
                <p className="mt-2 mb-0 text-[15px] leading-relaxed text-[#68716c]">
                  Edite a DSL e acompanhe a compilação e o formulário resultante.
                </p>
              </div>
            </div>

            <div className="playground-shell overflow-hidden rounded-md border border-[#c7cec9] bg-white shadow-[0_10px_30px_rgb(24_43_34_/_10%)]">
              <div className="playground-header flex min-h-[52px] items-center justify-between gap-3.5 border-b border-[#121815] bg-[#1f2925] px-3 py-2 text-[#f8faf8] max-md:flex-col max-md:items-stretch">
                <div
                  className={`compile-status inline-flex min-h-[30px] items-center gap-2 self-start rounded border px-2.5 py-1 text-xs font-semibold ${result.ok ? 'border-[#286a57] bg-[#17483a] text-[#bdf5df]' : 'border-[#8d433c] bg-[#632d29] text-[#ffd9d3]'}`}
                >
                  {result.ok ? <CheckCircle2 size={16} /> : <TriangleAlert size={16} />}
                  <span>
                    {result.ok
                      ? `${result.definition.fields.length} campos válidos`
                      : 'Erro na especificação'}
                  </span>
                </div>

                <div className="header-actions flex items-center justify-end gap-2 max-md:w-full max-[460px]:flex-wrap">
                  <label
                    className="sr-only absolute -m-px size-px overflow-hidden whitespace-nowrap [clip:rect(0,0,0,0)]"
                    htmlFor="example-select"
                  >
                    Exemplo
                  </label>
                  <select
                    id="example-select"
                    className="example-select h-[34px] w-[min(230px,28vw)] rounded-[5px] border border-[#52605a] bg-[#313d38] px-2.5 text-[#f8faf8] max-md:flex-1 max-[460px]:basis-full"
                    value={selectedExample}
                    onChange={(event) => loadExample(event.target.value)}
                  >
                    {examples.map((example) => (
                      <option key={example.id} value={example.id}>
                        {example.name}
                      </option>
                    ))}
                  </select>
                  <button
                    className="icon-button grid size-[34px] shrink-0 place-items-center rounded-[5px] border border-[#52605a] bg-[#313d38] p-0 text-[#f8faf8] hover:bg-[#43524c] disabled:cursor-not-allowed disabled:opacity-45"
                    type="button"
                    title="Restaurar exemplo"
                    aria-label="Restaurar exemplo"
                    onClick={() => loadExample(selectedExample)}
                  >
                    <RotateCcw size={18} />
                  </button>
                  <button
                    className="icon-button grid size-[34px] shrink-0 place-items-center rounded-[5px] border border-[#52605a] bg-[#313d38] p-0 text-[#f8faf8] hover:bg-[#43524c] disabled:cursor-not-allowed disabled:opacity-45"
                    type="button"
                    title="Baixar JSON"
                    aria-label="Baixar JSON"
                    disabled={!result.ok}
                    onClick={downloadJson}
                  >
                    <Download size={18} />
                  </button>
                  <button
                    className="download-react-button inline-flex h-[34px] min-w-[124px] items-center justify-center gap-2 rounded-[5px] border border-[#52605a] bg-[#313d38] px-3 text-xs font-bold whitespace-nowrap text-[#f8faf8] hover:bg-[#43524c] disabled:cursor-not-allowed disabled:opacity-45 max-sm:size-[34px] max-sm:min-w-0 max-sm:p-0 max-sm:[&_span]:sr-only"
                    type="button"
                    disabled={!result.ok || isDownloadingReact}
                    onClick={downloadReact}
                  >
                    <FileArchive size={17} aria-hidden="true" />
                    <span>{isDownloadingReact ? 'Gerando ZIP' : 'Baixar React'}</span>
                  </button>
                </div>
              </div>

              <div className="workspace grid h-[700px] min-h-0 grid-cols-[minmax(390px,.92fr)_minmax(470px,1.08fr)] max-lg:h-auto max-lg:grid-cols-1 max-lg:grid-rows-[minmax(560px,65vh)_minmax(620px,auto)] max-md:grid-rows-[610px_minmax(620px,auto)]">
                <section
                  className="workspace-panel editor-panel grid min-h-0 min-w-0 grid-rows-[48px_minmax(0,1fr)_auto] border-r border-[#cdd2ce] bg-white max-lg:border-r-0 max-lg:border-b"
                  aria-labelledby="editor-title"
                >
                  <div className="panel-toolbar flex min-w-0 items-center justify-between gap-3 border-b border-[#d9ddda] bg-[#f7f8f6] px-3.5">
                    <div className="panel-title flex min-w-0 items-center gap-2 text-[#38413d] [&_h2]:m-0 [&_h2]:text-[13px] [&_h2]:font-bold">
                      <FileCode2 size={17} aria-hidden="true" />
                      <h2 id="editor-title">Especificação</h2>
                    </div>
                    <div className="editor-actions flex min-w-0 items-center justify-end gap-2">
                      <span className="file-name overflow-hidden font-mono text-[11px] text-ellipsis whitespace-nowrap text-[#69716d] max-sm:hidden">
                        formulario.form
                      </span>
                      <button
                        className="ai-button inline-flex min-h-[30px] items-center justify-center gap-1.5 rounded-[5px] border border-[#d7a04f] bg-[#fff4dc] px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#563812] hover:bg-[#ffe8b8] disabled:cursor-not-allowed disabled:opacity-45"
                        type="button"
                        disabled={
                          !result.ok || assistanceGaps.length === 0 || aiState.status === 'loading'
                        }
                        onClick={suggestWithAi}
                      >
                        <Sparkles size={15} aria-hidden="true" />
                        {aiState.status === 'loading' ? 'Analisando' : 'Sugerir com IA'}
                      </button>
                    </div>
                  </div>
                  <div className="editor-surface min-h-0 overflow-hidden bg-[#fbfcfb]">
                    <DslEditor value={source} onChange={updateSource} />
                  </div>
                  {aiState.status !== 'idle' && aiState.status !== 'loading' && (
                    <section
                      className="ai-panel max-h-80 overflow-auto border-t border-[#decba9] bg-[#fffdf8] text-[#332a20]"
                      aria-labelledby="ai-panel-title"
                    >
                      <header className="ai-panel-header sticky top-0 z-1 flex min-h-[42px] items-center justify-between gap-3 border-b border-[#decba9] bg-[#fff8e8] px-3 py-2">
                        <div className="flex items-center gap-2 [&_h3]:m-0 [&_h3]:text-[13px] [&_h3]:font-bold">
                          <Sparkles size={16} aria-hidden="true" />
                          <h3 id="ai-panel-title">Sugestões da IA</h3>
                        </div>
                        <button
                          className="panel-close-button grid size-7 place-items-center rounded border-0 bg-transparent text-[#5d5143] hover:bg-[#f1e4cd]"
                          type="button"
                          title="Fechar sugestões"
                          aria-label="Fechar sugestões"
                          onClick={() => setAiState({ status: 'idle' })}
                        >
                          <X size={17} />
                        </button>
                      </header>

                      {aiState.status === 'error' ? (
                        <p
                          className="ai-panel-error m-0 px-3 py-4 text-[13px] text-[#8a2f28]"
                          role="alert"
                        >
                          {aiState.message}
                        </p>
                      ) : aiState.suggestions.length === 0 ? (
                        <p
                          className="ai-panel-empty m-0 px-3 py-4 text-[13px] text-[#5d665f]"
                          role="status"
                        >
                          A IA não apresentou sugestões aplicáveis.
                        </p>
                      ) : (
                        <>
                          <ul className="ai-suggestion-list m-0 grid list-none gap-px bg-[#eadfc9] p-0">
                            {aiState.suggestions.map((suggestion) => (
                              <li key={suggestion.key} className="bg-[#fffdf8] px-3 py-2.5">
                                <label className="grid cursor-pointer grid-cols-[18px_minmax(0,1fr)] gap-2.5 [&>span]:grid [&>span]:gap-1 [&_strong]:text-xs [&_span_span]:text-[13px] [&_small]:text-[11px] [&_small]:leading-relaxed [&_small]:text-[#746a5f]">
                                  <input
                                    type="checkbox"
                                    checked={selectedSuggestionKeys.has(suggestion.key)}
                                    onChange={() => toggleSuggestion(suggestion.key)}
                                  />
                                  <span>
                                    <strong>{gapsByKey.get(suggestion.key)?.label}</strong>
                                    <span>{suggestion.value}</span>
                                    <small>{suggestion.reason}</small>
                                  </span>
                                </label>
                              </li>
                            ))}
                          </ul>
                          <footer className="ai-panel-footer sticky bottom-0 flex min-h-[42px] items-center justify-between gap-3 border-t border-[#decba9] bg-[#fff8e8] px-3 py-2 text-xs [&_button]:rounded [&_button]:border [&_button]:border-[#9b672d] [&_button]:bg-[#80501f] [&_button]:px-2.5 [&_button]:py-1.5 [&_button]:font-bold [&_button]:text-white [&_button:disabled]:opacity-45">
                            <span>{selectedSuggestionKeys.size} selecionadas</span>
                            <button
                              type="button"
                              disabled={selectedSuggestionKeys.size === 0}
                              onClick={applySelectedSuggestions}
                            >
                              Aplicar selecionadas
                            </button>
                          </footer>
                        </>
                      )}
                    </section>
                  )}
                  <div
                    className={`diagnostic flex min-h-10 max-h-28 items-start gap-2 overflow-auto border-t border-[#d9ddda] px-3.5 py-2.5 text-xs leading-relaxed [&_svg]:mt-px [&_svg]:shrink-0 ${result.ok ? 'bg-[#eef9f4] text-[#1c644f]' : 'bg-[#fff2f0] text-[#8a2f28]'}`}
                    role="status"
                  >
                    {result.ok ? (
                      <>
                        <CheckCircle2 size={16} aria-hidden="true" />
                        <span>Estrutura válida</span>
                      </>
                    ) : (
                      <>
                        <TriangleAlert size={16} aria-hidden="true" />
                        <span>{result.message}</span>
                      </>
                    )}
                  </div>
                </section>

                <section
                  className="workspace-panel output-panel grid min-h-0 min-w-0 grid-rows-[48px_minmax(0,1fr)] bg-white max-lg:min-h-[620px]"
                  aria-labelledby="output-title"
                >
                  <div className="panel-toolbar output-toolbar flex min-w-0 items-center justify-between gap-3 border-b border-[#d9ddda] bg-[#f7f8f6] px-3.5 max-sm:min-h-[58px]">
                    <div className="panel-title flex min-w-0 items-center gap-2 text-[#38413d] [&_h2]:m-0 [&_h2]:text-[13px] [&_h2]:font-bold max-sm:hidden">
                      <Monitor size={17} aria-hidden="true" />
                      <h2 id="output-title">Resultado</h2>
                    </div>
                    <div className="toolbar-groups flex items-center gap-2 max-sm:w-full max-sm:justify-between">
                      <div
                        className="segmented-control inline-flex rounded-[5px] border border-[#c8ceca] bg-[#e9ecea] p-0.5"
                        aria-label="Visualização do resultado"
                      >
                        <button
                          type="button"
                          className={`inline-flex min-h-[28px] items-center gap-1.5 rounded border-0 px-2 py-1 text-xs ${view === 'preview' ? 'bg-white text-[#155d4c] shadow-sm' : 'bg-transparent text-[#59635e]'}`}
                          aria-pressed={view === 'preview'}
                          onClick={() => setView('preview')}
                        >
                          <Monitor size={15} /> Prévia
                        </button>
                        <button
                          type="button"
                          className={`inline-flex min-h-[28px] items-center gap-1.5 rounded border-0 px-2 py-1 text-xs ${view === 'json' ? 'bg-white text-[#155d4c] shadow-sm' : 'bg-transparent text-[#59635e]'}`}
                          aria-pressed={view === 'json'}
                          onClick={() => setView('json')}
                        >
                          <Code2 size={15} /> JSON
                        </button>
                      </div>
                      {view === 'preview' && (
                        <div
                          className="icon-segment inline-flex rounded-[5px] border border-[#c8ceca] bg-[#e9ecea] p-0.5"
                          aria-label="Largura da prévia"
                        >
                          <button
                            type="button"
                            title="Visualização desktop"
                            aria-label="Visualização desktop"
                            aria-pressed={device === 'desktop'}
                            className={`grid size-7 place-items-center rounded border-0 ${device === 'desktop' ? 'bg-white text-[#155d4c] shadow-sm' : 'bg-transparent text-[#59635e]'}`}
                            onClick={() => setDevice('desktop')}
                          >
                            <Monitor size={16} />
                          </button>
                          <button
                            type="button"
                            title="Visualização celular"
                            aria-label="Visualização celular"
                            aria-pressed={device === 'mobile'}
                            className={`grid size-7 place-items-center rounded border-0 ${device === 'mobile' ? 'bg-white text-[#155d4c] shadow-sm' : 'bg-transparent text-[#59635e]'}`}
                            onClick={() => setDevice('mobile')}
                          >
                            <Smartphone size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="output-surface min-h-0 overflow-auto bg-[#eef0ed] p-6 max-sm:p-3">
                    {!result.ok ? (
                      <div
                        className="empty-output grid min-h-full place-content-center justify-items-center gap-2.5 text-center text-[#7d4b43] [&_p]:m-0 [&_p]:text-[13px]"
                        role="status"
                      >
                        <TriangleAlert size={28} aria-hidden="true" />
                        <p>Corrija a especificação para atualizar o resultado.</p>
                      </div>
                    ) : view === 'json' ? (
                      <pre className="json-output mx-auto min-h-full max-w-[900px] overflow-auto rounded-md border border-[#101512] bg-[#202823] p-[22px] font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-[#dcebe4]">
                        <code>{JSON.stringify(result.definition, null, 2)}</code>
                      </pre>
                    ) : (
                      <div
                        className={`preview-canvas mx-auto min-h-full bg-white p-7 shadow-sm transition-[max-width] ${device === 'mobile' ? 'max-w-[390px]' : 'max-w-[760px]'}`}
                      >
                        <PreviewForm
                          key={`${result.definition.name}-${result.definition.fields.map((field) => field.id).join('-')}`}
                          definition={result.definition}
                        />
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </section>

          <section
            id="dsl"
            className="docs-section mx-auto max-w-[1140px] border-b border-[#e1e4e2] px-12 py-[72px] max-md:px-5 max-md:py-[54px]"
            aria-labelledby="dsl-title"
          >
            <div className="section-heading mb-[34px] grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 max-md:grid-cols-[30px_minmax(0,1fr)] max-md:gap-2">
              <span className="pt-1 font-mono text-xs font-bold text-[#1b7460]">03</span>
              <div>
                <h2
                  id="dsl-title"
                  className="m-0 text-[28px] leading-tight font-bold text-[#1d2924] max-md:text-2xl"
                >
                  Sintaxe da DSL
                </h2>
                <p className="mt-2 mb-0 text-[15px] leading-relaxed text-[#68716c]">
                  As palavras-chave descrevem conteúdo, tipo e regras de cada campo.
                </p>
              </div>
            </div>
            <div
              className="reference-table-wrapper overflow-x-auto rounded-[5px] border border-[#d9dedb]"
              tabIndex={0}
              aria-label="Tabela rolável de referência da DSL"
            >
              <table className="reference-table w-full border-collapse text-left text-[13px] [&_th]:border-b [&_th]:border-[#e1e5e2] [&_th]:bg-[#f1f4f2] [&_th]:px-3.5 [&_th]:py-3 [&_th]:text-[11px] [&_th]:text-[#4b5550] [&_th]:uppercase [&_td]:border-b [&_td]:border-[#e1e5e2] [&_td]:px-3.5 [&_td]:py-3 [&_td]:align-top [&_tbody_tr:last-child_td]:border-b-0 [&_td:first-child]:whitespace-nowrap [&_td:last-child]:whitespace-nowrap [&_code]:rounded-sm [&_code]:bg-[#edf5f1] [&_code]:px-1 [&_code]:py-px [&_code]:text-xs [&_code]:text-[#155d4c]">
                <thead>
                  <tr>
                    <th>Palavra-chave</th>
                    <th>Finalidade</th>
                    <th>Exemplo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>formulario</code>
                    </td>
                    <td>Define o nome do formulário.</td>
                    <td>
                      <code>formulario "Contato"</code>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>campo</code>
                    </td>
                    <td>Inicia a definição de um controle.</td>
                    <td>
                      <code>campo email {'{'}</code>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>tipo</code>
                    </td>
                    <td>Escolhe o controle e sua validação.</td>
                    <td>
                      <code>tipo email</code>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>obrigatorio</code>
                    </td>
                    <td>Indica se o preenchimento é necessário.</td>
                    <td>
                      <code>obrigatorio verdadeiro</code>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>ajuda</code>
                    </td>
                    <td>Associa uma orientação ao campo.</td>
                    <td>
                      <code>ajuda "Use seu e-mail principal"</code>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>opcoes</code>
                    </td>
                    <td>Informa os itens de uma seleção.</td>
                    <td>
                      <code>opcoes ["Sim", "Não"]</code>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="reference-note mt-[18px] mb-0 text-[13px] leading-[1.7] text-[#59645e] [&_code]:rounded-sm [&_code]:bg-[#edf5f1] [&_code]:px-1 [&_code]:py-px [&_code]:text-xs [&_code]:text-[#155d4c]">
              Tipos disponíveis: <code>texto</code>, <code>email</code>, <code>senha</code>,{' '}
              <code>numero</code>, <code>textarea</code>, <code>selecao</code>,{' '}
              <code>checkbox</code>, <code>cpf</code> e <code>cnpj</code>.
            </p>
          </section>

          <section
            id="acessibilidade"
            className="docs-section mx-auto max-w-[1140px] border-b border-[#e1e4e2] px-12 py-[72px] max-md:px-5 max-md:py-[54px]"
            aria-labelledby="a11y-title"
          >
            <div className="section-heading mb-[34px] grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 max-md:grid-cols-[30px_minmax(0,1fr)] max-md:gap-2">
              <span className="pt-1 font-mono text-xs font-bold text-[#1b7460]">04</span>
              <div>
                <h2
                  id="a11y-title"
                  className="m-0 text-[28px] leading-tight font-bold text-[#1d2924] max-md:text-2xl"
                >
                  Acessibilidade nos formulários
                </h2>
                <p className="mt-2 mb-0 text-[15px] leading-relaxed text-[#68716c]">
                  O gerador aplica padrões de acessibilidade diretamente nos componentes produzidos.
                </p>
              </div>
            </div>
            <div className="feature-grid grid grid-cols-2 border-t border-l border-[#dce1de] max-md:grid-cols-1 max-[460px]:block max-[460px]:border-b">
              <article className="min-w-0 border-r border-b border-[#dce1de] p-[22px] [&_svg]:text-[#1b7460] [&_h3]:mt-2.5 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:text-[#2a3630] [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-relaxed [&_p]:text-[#626c67] [&_code]:rounded-sm [&_code]:bg-[#edf5f1] [&_code]:px-1 [&_code]:text-xs [&_code]:text-[#155d4c]">
                <ShieldCheck size={21} aria-hidden="true" />
                <h3>Rótulos associados</h3>
                <p>
                  Cada controle recebe <code>id</code> e um <code>label</code> associado.
                </p>
              </article>
              <article className="min-w-0 border-r border-b border-[#dce1de] p-[22px] [&_svg]:text-[#1b7460] [&_h3]:mt-2.5 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:text-[#2a3630] [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-relaxed [&_p]:text-[#626c67]">
                <ShieldCheck size={21} aria-hidden="true" />
                <h3>Estados comunicados</h3>
                <p>Obrigatoriedade, erros e descrições usam atributos ARIA explícitos.</p>
              </article>
              <article className="min-w-0 border-r border-b border-[#dce1de] p-[22px] [&_svg]:text-[#1b7460] [&_h3]:mt-2.5 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:text-[#2a3630] [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-relaxed [&_p]:text-[#626c67]">
                <ShieldCheck size={21} aria-hidden="true" />
                <h3>Erros navegáveis</h3>
                <p>O resumo contém links para os campos e o foco vai ao primeiro erro.</p>
              </article>
              <article className="min-w-0 border-r border-b border-[#dce1de] p-[22px] [&_svg]:text-[#1b7460] [&_h3]:mt-2.5 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:text-[#2a3630] [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-relaxed [&_p]:text-[#626c67] [&_code]:rounded-sm [&_code]:bg-[#edf5f1] [&_code]:px-1 [&_code]:text-xs [&_code]:text-[#155d4c]">
                <ShieldCheck size={21} aria-hidden="true" />
                <h3>Validação testável</h3>
                <p>
                  O modo completo inclui teste automatizado com <code>jest-axe</code>.
                </p>
              </article>
            </div>
            <aside className="scope-note mt-6 border-l-4 border-[#d49b43] bg-[#fff9ec] px-[18px] py-[15px] text-[13px] leading-relaxed text-[#55442e]">
              <strong>Escopo:</strong> o FormGen cuida da acessibilidade do formulário gerado. A
              aplicação que o utiliza continua responsável pelo restante da página, incluindo
              navegação, contraste global, títulos e estrutura do conteúdo.
            </aside>
          </section>

          <section
            id="ia"
            className="docs-section mx-auto max-w-[1140px] border-b border-[#e1e4e2] px-12 py-[72px] max-md:px-5 max-md:py-[54px]"
            aria-labelledby="ai-title"
          >
            <div className="section-heading mb-[34px] grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 max-md:grid-cols-[30px_minmax(0,1fr)] max-md:gap-2">
              <span className="pt-1 font-mono text-xs font-bold text-[#1b7460]">05</span>
              <div>
                <h2
                  id="ai-title"
                  className="m-0 text-[28px] leading-tight font-bold text-[#1d2924] max-md:text-2xl"
                >
                  Assistência de IA
                </h2>
                <p className="mt-2 mb-0 text-[15px] leading-relaxed text-[#68716c]">
                  Conteúdo complementar sem alterar decisões estruturais do formulário.
                </p>
              </div>
            </div>
            <div className="ai-docs-layout mb-6 grid grid-cols-2 gap-10 max-md:grid-cols-1 max-md:gap-5">
              <div className="border-l-2 border-[#c7d9d1] py-1 pl-[18px] [&_svg]:text-[#1b7460] [&_h3]:mt-2.5 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:text-[#2a3630] [&_ul]:mt-2 [&_ul]:mb-0 [&_ul]:pl-[18px] [&_ul]:text-[13px] [&_ul]:leading-7 [&_ul]:text-[#59635e]">
                <Sparkles size={22} aria-hidden="true" />
                <h3>O que a IA pode sugerir</h3>
                <ul>
                  <li>Descrição do formulário</li>
                  <li>Texto de ajuda dos campos</li>
                  <li>Placeholders ausentes</li>
                </ul>
              </div>
              <div className="border-l-2 border-[#c7d9d1] py-1 pl-[18px] [&_svg]:text-[#1b7460] [&_h3]:mt-2.5 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:text-[#2a3630] [&_ul]:mt-2 [&_ul]:mb-0 [&_ul]:pl-[18px] [&_ul]:text-[13px] [&_ul]:leading-7 [&_ul]:text-[#59635e]">
                <ShieldCheck size={22} aria-hidden="true" />
                <h3>O que permanece protegido</h3>
                <ul>
                  <li>Campos, rótulos e tipos</li>
                  <li>Obrigatoriedade e validações</li>
                  <li>Texto já escrito na DSL</li>
                </ul>
              </div>
            </div>
            <pre
              className="mt-3 overflow-auto rounded-[5px] border border-[#111713] bg-[#202823] px-[18px] py-4 font-mono text-xs leading-[1.7] text-[#dcebe4]"
              tabIndex={0}
            >
              <code>npx formgen generate forms/cadastro.form --assist --output src/forms</code>
            </pre>
          </section>

          <section
            id="arquivos-gerados"
            className="docs-section mx-auto max-w-[1140px] border-b border-[#e1e4e2] px-12 py-[72px] max-md:px-5 max-md:py-[54px]"
            aria-labelledby="files-title"
          >
            <div className="section-heading mb-[34px] grid grid-cols-[38px_minmax(0,1fr)] gap-3.5 max-md:grid-cols-[30px_minmax(0,1fr)] max-md:gap-2">
              <span className="pt-1 font-mono text-xs font-bold text-[#1b7460]">06</span>
              <div>
                <h2
                  id="files-title"
                  className="m-0 text-[28px] leading-tight font-bold text-[#1d2924] max-md:text-2xl"
                >
                  Arquivos gerados
                </h2>
                <p className="mt-2 mb-0 text-[15px] leading-relaxed text-[#68716c]">
                  O formulário fica separado dos componentes compartilhados do FormGen.
                </p>
              </div>
            </div>
            <div
              className="file-tree max-w-[600px] overflow-auto rounded-[5px] bg-[#202823] p-5 font-mono leading-[1.7] whitespace-pre text-[#dcebe4]"
              tabIndex={0}
              aria-label="Estrutura rolável de arquivos gerados"
            >
              <code>{`src/
├── forms/
│   ├── CadastroForm.tsx
│   └── useCadastroForm.ts
└── components/
    └── formgen/
        ├── Input.tsx
        ├── Select.tsx
        ├── Checkbox.tsx
        └── ErrorSummary.tsx`}</code>
            </div>
            <p className="mt-5 mb-0 max-w-[720px] text-sm leading-[1.7] text-[#59635e]">
              Os componentes usam classes Tailwind e ficam no projeto consumidor, permitindo
              inspeção e adaptação visual sem esconder a implementação de acessibilidade.
            </p>
          </section>
        </main>
      </div>

      <footer className="site-footer flex min-h-[100px] items-center justify-between gap-6 bg-[#1f2925] px-7 py-6 text-[#dce5e0] max-md:flex-col max-md:items-start max-md:px-5">
        <div className="grid gap-1">
          <strong>FormGen</strong>
          <span className="text-xs text-[#aebbb5]">Gerador de formulários React acessíveis.</span>
        </div>
        <a
          className="inline-flex items-center gap-1.5 text-xs font-bold no-underline"
          href="https://github.com/Lauaneoc/formgen"
          target="_blank"
          rel="noreferrer"
        >
          Código-fonte <ExternalLink size={15} aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}
