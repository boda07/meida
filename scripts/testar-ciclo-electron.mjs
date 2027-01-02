import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EventEmitter } from "node:events";
import path from "node:path";
import { runInNewContext } from "node:vm";
import estadoJanela from "../electron/estado-janela.cjs";

const entrada = new URL("../electron/main.cjs", import.meta.url);
const codigo = readFileSync(entrada, "utf8");
const noop = () => {};
const tick = () => new Promise((resolve) => setImmediate(resolve));
const perfil = path.resolve("perfil-electron-teste");
const ficheiro = path.join(perfil, "desktop-config.json");
const principal = { workArea: { x: 0, y: 0, width: 1920, height: 1040 } };

function arrancar({ versao, dev = false, config = {}, cache, storage, falharGravacao = false, prazoCurto = false, monitores = [principal], anunciar = true, respostas = [] }) {
  const eventos = [];
  const janelas = [];
  const pedidosHealth = [];
  const handlers = new Map();
  const erros = [];
  const avisos = [];
  const files = new Map([[ficheiro, JSON.stringify(config)]]);
  const ler = () => JSON.parse(files.get(ficheiro));
  const sessao = {
    clearCache() {
      eventos.push("cache");
      return cache?.();
    },
    clearStorageData({ storages }) {
      assert.deepEqual([...storages], ["serviceworkers", "cachestorage"]);
      eventos.push("storage");
      return storage?.();
    },
    setPermissionRequestHandler: noop,
    setPermissionCheckHandler: noop,
  };
  class BrowserWindow extends EventEmitter {
    constructor({ x, y, width, height }) {
      super();
      eventos.push("janela");
      janelas.push(this);
      this.bounds = { x, y, width, height };
      this.maximizada = false;
      this.minimizada = false;
      this.visivel = false;
      this.webContents = {
        session: sessao, on: noop, setWindowOpenHandler: noop, openDevTools: noop,
        send: (canal, valor) => avisos.push([canal, valor]),
      };
    }
    close() { this.emit("close"); }
    isDestroyed() { return false; }
    isVisible() { return this.visivel; }
    isMaximized() { return this.maximizada; }
    isMinimized() { return this.minimizada; }
    isFullScreen() { return false; }
    getNormalBounds() { return this.bounds; }
    setBounds(bounds) { this.bounds = { ...bounds }; }
    show() { this.visivel = true; }
    maximize() {
      this.maximizada = true;
      this.emit("maximize");
    }
    loadFile() { eventos.push("splash"); }
    async loadURL() { eventos.push("interface"); }
  }
  const app = Object.assign(new EventEmitter(), {
    getPath: () => perfil,
    getVersion: () => versao,
    isPackaged: !dev,
    requestSingleInstanceLock: () => true,
    whenReady: () => Promise.resolve(),
    relaunch() { eventos.push("relaunch"); },
    quit() {
      let impedido = false;
      this.emit("before-quit");
      this.emit("will-quit", { preventDefault() { impedido = true; } });
      if (!impedido) {
        eventos.push("quit");
        this.emit("quit", {}, 0);
      }
    },
  });
  const backend = Object.assign(new EventEmitter(), {
    exitCode: null,
    signalCode: null,
    kill(sinal) { eventos.push(sinal || "SIGTERM"); },
  });
  const updater = Object.assign(new EventEmitter(), {
    checkForUpdates: async () => ({ updateInfo: { version: "2.0.8" } }),
    quitAndInstall() { assert.fail("o instalador explícito não deve ser chamado"); },
  });
  // Imita o contrato instalado de electron-updater: instala ao receber quit.
  updater.once("update-downloaded", () => {
    app.once("quit", () => {
      if (updater.autoInstallOnAppQuit) eventos.push("instalador");
    });
  });
  const fs = {
    readFileSync(f) {
      if (f === path.join(perfil, "porta.txt")) return "5175";
      if (!files.has(f)) throw new Error("Ficheiro em falta");
      return files.get(f);
    },
    mkdirSync: noop,
    openSync: () => 1,
    writeSync: noop,
    writeFileSync(f, conteudo) { files.set(f, conteudo); },
    renameSync(origem, destino) {
      if (falharGravacao) throw new Error("Falha de escrita simulada");
      files.set(destino, files.get(origem));
      files.delete(origem);
      eventos.push("config");
    },
    unlinkSync(f) { files.delete(f); },
  };
  const modulos = {
    electron: {
      app, BrowserWindow, session: { defaultSession: sessao },
      screen: { getAllDisplays: () => monitores, getPrimaryDisplay: () => principal },
      ipcMain: { handle: (nome, fn) => handlers.set(nome, fn) },
      Menu: { setApplicationMenu: noop, buildFromTemplate: noop },
      dialog: { showMessageBox() { assert.fail("nenhuma caixa deve interromper a reprodução"); } },
    },
    path, fs,
    http: { get: (url, responder) => {
      pedidosHealth.push(url);
      const req = Object.assign(new EventEmitter(), { setTimeout: noop });
      queueMicrotask(() => responder({ resume: noop, statusCode: respostas.shift() ?? 200 }));
      return req;
    } },
    child_process: { spawn: (_exe, _args, opcoes) => {
      assert.equal(opcoes.stdio[3], "ipc");
      eventos.push("backend");
      if (anunciar) queueMicrotask(() => backend.emit("message", { tipo: "backend-listening", porta: 5175 }));
      return backend;
    } },
    "electron-updater": { autoUpdater: updater },
    "./discord-presence.cjs": { shutdown: noop },
    "./adblock.cjs": { installAdBlock: noop },
    "./autoplay.cjs": {},
    "./navegacao.cjs": {},
    "./estado-janela.cjs": estadoJanela,
  };
  runInNewContext(codigo, {
    require(nome) {
      assert.ok(Object.hasOwn(modulos, nome), nome);
      return modulos[nome];
    },
    process: { versions: { electron: "teste", node: "teste" }, env: dev ? { ELECTRON_DEV: "1" } : {}, resourcesPath: perfil, platform: "win32" },
    __dirname: perfil,
    console: { log: noop, error: (...args) => erros.push(args) },
    setInterval: noop,
    clearTimeout,
    setTimeout: prazoCurto ? (fn, ms) => setTimeout(fn, ms === 5000 ? 1 : 5) : setTimeout,
    URL,
  }, entrada.pathname);
  return { eventos, ler, erros, handlers, app, backend, updater, avisos, janelas, pedidosHealth };
}

const original = { mode: "remote", url: "https://exemplo.invalid", outra: { manter: true }, ultimaVersao: "2.0.6" };
const cache = Promise.withResolvers();
const storage = Promise.withResolvers();
const atualizacao = arrancar({ versao: "2.0.7", config: original, cache: () => cache.promise, storage: () => storage.promise });
await tick();
assert.deepEqual(atualizacao.eventos, ["backend", "cache", "storage"]);
cache.resolve();
await tick();
assert.deepEqual(atualizacao.eventos, ["backend", "cache", "storage"]);
assert.deepEqual(atualizacao.ler(), original);
storage.resolve();
await tick();
assert.deepEqual(atualizacao.eventos, ["backend", "cache", "storage", "config", "janela", "splash", "janela", "interface"]);
assert.deepEqual(atualizacao.ler(), { ...original, ultimaVersao: "2.0.7" });

const alterou = atualizacao.handlers.get("set-server-config")({ senderFrame: { url: "http://127.0.0.1:5175" } }, { mode: "local" });
assert.equal(alterou.ok, true);
assert.deepEqual(atualizacao.ler(), { ...original, mode: "local", url: "", ultimaVersao: "2.0.7" });
const repetido = arrancar({ versao: "2.0.7", config: atualizacao.ler() });
await tick();
assert.deepEqual(repetido.eventos, ["backend", "janela", "splash", "janela", "interface"]);

const portaPorIpc = arrancar({ versao: "2.0.7", config: atualizacao.ler(), anunciar: false });
await tick();
assert.deepEqual(portaPorIpc.pedidosHealth, []);
portaPorIpc.backend.emit("message", { tipo: "backend-listening", porta: "5176" });
await tick();
assert.deepEqual(portaPorIpc.pedidosHealth, []);
portaPorIpc.backend.emit("message", { tipo: "backend-listening", porta: 5176 });
await tick();
assert.deepEqual(portaPorIpc.pedidosHealth, ["http://127.0.0.1:5176/api/health"]);
assert.ok(portaPorIpc.eventos.includes("interface"));
const consultar = (porta) => portaPorIpc.handlers.get("get-server-config")({
  senderFrame: { url: `http://127.0.0.1:${porta}/settings` },
});
assert.equal(consultar(5176).mode, "local");
assert.equal(consultar(5175).ok, false);
assert.equal(consultar(5177).ok, false);
portaPorIpc.backend.emit("message", { tipo: "backend-listening", porta: 5177 });
assert.equal(consultar(5177).ok, false);
const indisponivel = arrancar({ versao: "2.0.7", config: atualizacao.ler(), respostas: [503, 200] });
await tick();
assert.equal(indisponivel.eventos.includes("interface"), false);
await new Promise((resolve) => setTimeout(resolve, 560));
assert.equal(indisponivel.pedidosHealth.length, 2);
assert.equal(indisponivel.eventos.filter((v) => v === "interface").length, 1);

const semMarcador = arrancar({ versao: "2.0.7", config: { mode: "local" } });
await tick();
assert.deepEqual(semMarcador.eventos.slice(0, 4), ["backend", "cache", "storage", "config"]);
assert.deepEqual(semMarcador.ler(), { mode: "local", ultimaVersao: "2.0.7" });

const dev = arrancar({ versao: "2.0.7", dev: true, config: original });
await tick();
assert.deepEqual(dev.eventos, ["janela", "splash", "janela", "interface"]);
assert.deepEqual(dev.ler(), original);

const restante = Promise.withResolvers();
const comFalha = arrancar({
  versao: "2.0.7", config: original,
  cache: () => Promise.reject(new Error("Falha simulada")),
  storage: () => restante.promise,
});
await tick();
assert.deepEqual(comFalha.eventos, ["backend", "cache", "storage"]);
restante.resolve();
await tick();
assert.deepEqual(comFalha.eventos, ["backend", "cache", "storage", "janela", "splash", "janela", "interface"]);
assert.deepEqual(comFalha.ler(), original);
assert.equal(comFalha.erros.length, 1);

const semGravar = arrancar({ versao: "2.0.7", config: original, falharGravacao: true });
await tick();
assert.deepEqual(semGravar.ler(), original);
assert.equal(semGravar.erros.length, 1);
assert.ok(semGravar.eventos.includes("interface"));

console.log("Cache por versão, ordem do arranque e preservação da configuração verificadas.");

const ambiente = { versao: "2.0.7", config: { ultimaVersao: "2.0.7" } };
const secundario = { workArea: { x: -1600, y: 0, width: 1600, height: 900 } };
const geometria = { x: -1500, y: 50, width: 1100, height: 750 };
const configuracao = { ...original, ultimaVersao: ambiente.versao, janela: { ...geometria, maximizada: true } };
const comDoisMonitores = arrancar({ ...ambiente, config: configuracao, monitores: [principal, secundario] });
await tick();
const janela = comDoisMonitores.janelas.at(-1);
assert.deepEqual(janela.getNormalBounds(), geometria);
assert.equal(janela.isMaximized(), false);
janela.emit("ready-to-show");
assert.equal(janela.isMaximized(), true);
janela.minimizada = true;
janela.maximizada = false;
janela.close();
assert.deepEqual(comDoisMonitores.ler(), configuracao);

janela.minimizada = false;
janela.emit("unmaximize");
const redimensionada = { x: -1450, y: 65, width: 1150, height: 765 };
janela.bounds = redimensionada;
janela.close();
assert.deepEqual(comDoisMonitores.ler(), { ...configuracao, janela: { ...redimensionada, maximizada: false } });

const reaberta = arrancar({ ...ambiente, config: comDoisMonitores.ler(), monitores: [principal, secundario] });
await tick();
const janelaNormal = reaberta.janelas.at(-1);
janelaNormal.emit("ready-to-show");
assert.equal(janelaNormal.isMaximized(), false);
assert.deepEqual(janelaNormal.getNormalBounds(), redimensionada);

const arredondada = arrancar({ ...ambiente, config: configuracao, monitores: [principal, secundario] });
await tick();
const janelaComEscala = arredondada.janelas.at(-1);
janelaComEscala.setBounds = (bounds) => { janelaComEscala.bounds = { ...bounds, width: bounds.width + 2 }; };
janelaComEscala.emit("ready-to-show");
janelaComEscala.close();
assert.deepEqual(arredondada.ler(), configuracao);

const semMonitorSecundario = arrancar({ ...ambiente, config: configuracao });
await tick();
assert.deepEqual(semMonitorSecundario.janelas.at(-1).getNormalBounds(), { x: 410, y: 145, width: 1100, height: 750 });
assert.deepEqual(repetido.janelas.at(-1).getNormalBounds(), { x: 300, y: 100, width: 1320, height: 840 });
const pequeno = { workArea: { x: 0, y: 0, width: 800, height: 580 } };
assert.deepEqual(estadoJanela.restaurarJanela(geometria, [pequeno], pequeno), {
  bounds: pequeno.workArea, minWidth: 800, minHeight: 580, maximizada: false,
});
assert.deepEqual(estadoJanela.restaurarJanela({ ...geometria, width: -1, maximizada: true }, [principal], principal), {
  bounds: { x: 300, y: 100, width: 1320, height: 840 }, minWidth: 900, minHeight: 600, maximizada: false,
});
assert.deepEqual(estadoJanela.restaurarJanela({ x: 1750, y: 800, width: 1100, height: 750 }, [principal], principal).bounds, {
  x: 820, y: 290, width: 1100, height: 750,
});
console.log("Restauro da geometria e da maximização verificado, incluindo monitor desligado.");

const remetente = { senderFrame: { url: "http://127.0.0.1:5175" } };
const atualizar = arrancar(ambiente);
await tick();
const inicio = atualizar.eventos.length;
atualizar.updater.emit("update-downloaded", { version: "2.0.8" });
atualizar.updater.emit("update-downloaded", { version: "2.0.8" });
assert.deepEqual(atualizar.eventos.slice(inicio), []);
assert.deepEqual(atualizar.avisos, [["update-ready", "2.0.8"]]);
assert.equal(atualizar.handlers.get("get-update-ready")(remetente), "2.0.8");
assert.equal(atualizar.handlers.get("get-update-ready")({ senderFrame: { url: "https://externo.invalid" } }), null);
assert.equal((await atualizar.handlers.get("check-update")(remetente)).status, "ready");
assert.equal(atualizar.updater.autoRunAppAfterInstall, false);

atualizar.app.emit("window-all-closed");
atualizar.app.quit();
await tick();
assert.deepEqual(atualizar.eventos.slice(inicio), ["SIGTERM"]);
atualizar.backend.signalCode = "SIGTERM";
atualizar.backend.emit("exit", null, "SIGTERM");
await tick();
assert.deepEqual(atualizar.eventos.slice(inicio), ["SIGTERM", "quit", "instalador"]);

const reiniciar = arrancar(ambiente);
await tick();
reiniciar.updater.emit("update-downloaded", { version: "2.0.8" });
const inicioReinicio = reiniciar.eventos.length;
reiniciar.handlers.get("restart-app")(remetente);
reiniciar.backend.emit("exit", null, "SIGTERM");
await tick();
assert.deepEqual(reiniciar.eventos.slice(inicioReinicio), ["relaunch", "SIGTERM", "quit"]);

const bloqueado = arrancar({ ...ambiente, prazoCurto: true });
await tick();
bloqueado.updater.emit("update-downloaded", { version: "2.0.8" });
const inicioBloqueado = bloqueado.eventos.length;
bloqueado.app.quit();
await new Promise((resolve) => setTimeout(resolve, 25));
assert.deepEqual(bloqueado.eventos.slice(inicioBloqueado), ["SIGTERM", "SIGKILL", "quit"]);
assert.equal(bloqueado.erros.length, 1);
console.log("Aviso de atualização, instalação ao fechar e saída do backend verificados.");
