// server/controllers/iaHerramientasController.js
const mongoose = require("mongoose");
const EjercicioInstancia = require("../models/ejercicioInstancia");
const Session = require("../models/session");
const { EjercicioRolePlay } = require("../models/modulo");

const {
  buildHerramientasPrompt,
  normalizeHerramientasResult,
  addLabelsToHerramientasResult,
  normalizeToolKeys,
} = require("../utils/analisisHerramientasIA");

const { callLLMJson } = require("../utils/llmClient");

function isObj(v) { return v && typeof v === "object" && !Array.isArray(v); }

/* Lo que manda el navegador manda, pero un campo vacío no borra lo guardado:
   tras recargar la página la sesión llegaba sin transcripción y el análisis
   se rechazaba aunque la instancia sí la tenía. */
function conLoGuardado(guardado, enviado) {
  const base = isObj(guardado) ? { ...guardado } : {};
  if (!isObj(enviado)) return base;
  for (const [k, v] of Object.entries(enviado)) {
    const vacio = v == null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);
    if (!vacio || !(k in base)) base[k] = v;
  }
  return base;
}
function toBool(v, fallback = false) {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (s === "true") return true;
    if (s === "false") return false;
  }
  return fallback;
}
function now() { return new Date(); }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function normalizeHerramientasInput(herramientasRaw) {
  if (isObj(herramientasRaw)) return herramientasRaw;
  if (Array.isArray(herramientasRaw)) {
    const out = {};
    for (const k of herramientasRaw) {
      if (typeof k === "string" && k.trim()) out[k.trim()] = true;
    }
    return out;
  }
  return {};
}

function hasAnyEnabledTool(herramientas = {}) {
  if (!herramientas || typeof herramientas !== "object") return false;
  return Object.keys(herramientas).some((k) => herramientas[k] === true);
}

function setHerramientasInInstance(inst, evaluacionHerramientas, fuente = "real", replace = true) {
  const t = now();
  inst.evaluacionHerramientas = replace
    ? evaluacionHerramientas
    : { ...(inst.evaluacionHerramientas || {}), ...(evaluacionHerramientas || {}) };
  if (!inst.analisisFuente) inst.analisisFuente = fuente;
  if (!inst.respuestas) inst.respuestas = {};
  if (!inst.respuestas.rolePlaying) inst.respuestas.rolePlaying = {};
  inst.respuestas.rolePlaying.evaluacionHerramientas = inst.evaluacionHerramientas;
  inst.respuestas.rolePlaying.herramientasSavedAt = t.toISOString();
  if (typeof inst.markModified === "function") {
    inst.markModified("evaluacionHerramientas");
    inst.markModified("respuestas");
    inst.markModified("respuestas.rolePlaying");
    inst.markModified("respuestas.rolePlaying.evaluacionHerramientas");
    inst.markModified("respuestas.rolePlaying.herramientasSavedAt");
  }
  return inst;
}

async function resolveHerramientasConfig({ ejercicioId, herramientasRaw }) {
  let detalle = null;
  // "sandbox" no es un ObjectId: sin este filtro la consulta lanza y el
  // trastorno configurado se pierde en silencio.
  if (ejercicioId && mongoose.isValidObjectId(String(ejercicioId))) {
    try {
      // El trastorno configurado nunca se le muestra al estudiante: es lo
      // que tiene que diagnosticar. Aquí sí hace falta para poder comparar.
      detalle = await EjercicioRolePlay.findOne({ ejercicio: ejercicioId })
        .select("herramientas trastorno")
        .lean();
    } catch { detalle = null; }
  }
  const herramientasFromReq = normalizeHerramientasInput(herramientasRaw);
  const herramientasFromDb = normalizeHerramientasInput(detalle?.herramientas);
  const herramientas = hasAnyEnabledTool(herramientasFromReq)
    ? herramientasFromReq
    : hasAnyEnabledTool(herramientasFromDb)
    ? herramientasFromDb
    : {};
  return { herramientas, trastornoConfigurado: String(detalle?.trastorno || "").trim() };
}

async function resolveInstancia({ instanciaId, ejercicioId, moduloInstanciaId, userId }) {
  if (instanciaId) {
    const inst = await EjercicioInstancia.findOne({
      _id: instanciaId,
      // Solo la sesión del propio estudiante: antes bastaba el id para escribir en la de otro.
      $or: [{ estudiante: userId }, { usuario: userId }],
    });
    if (inst) return inst;
  }
  if (!userId || !ejercicioId) return null;
  const q = { ejercicio: ejercicioId, $or: [{ estudiante: userId }, { usuario: userId }] };
  if (moduloInstanciaId) q.moduloInstancia = moduloInstanciaId;
  return EjercicioInstancia.findOne(q).sort({ createdAt: -1, updatedAt: -1 });
}

function extractHerramientasDataFromInstance(inst) {
  const rp = inst?.respuestas?.rolePlaying || {};
  return rp?.payload || rp?.sessionData || rp?.data || rp || {};
}

async function callLLMJsonWithRetry(opts, retries = 1) {
  try { return await callLLMJson(opts); }
  catch (e) {
    if (retries <= 0) throw e;
    await sleep(1200);
    return callLLMJsonWithRetry(opts, retries - 1);
  }
}

module.exports.analizarHerramientas = async (req, res) => {
  try {
    const {
      ejercicioId,
      herramientas: herramientasRaw,
      data,
      instanciaId,
      moduloInstanciaId,
      sessionId,
      replace: replaceRaw = true,
      fuente = "real",
      esTutorial: esTutorialRaw = false,
    } = req.body || {};

    const replace = toBool(replaceRaw, true);
    const esTutorial = toBool(esTutorialRaw, false);

    if (!ejercicioId) return res.status(400).json({ message: "Falta ejercicioId" });

    const userId = req.user?._id || req.user?.id || null;

    // Instancia: se omite en modo tutorial/sandbox
    let inst = null;
    if (!esTutorial) {
      inst = await resolveInstancia({ instanciaId, ejercicioId, moduloInstanciaId, userId });

      if (!inst) {
        return res.status(400).json({
          message: "No se encontró instancia (EjercicioInstancia). Asegura que el FE envía instanciaId.",
          debug: { hasReqUser: Boolean(userId), instanciaId: instanciaId || null, moduloInstanciaId: moduloInstanciaId || null, ejercicioId: ejercicioId || null },
        });
      }
    }

    let resolvedData = inst
      ? conLoGuardado(extractHerramientasDataFromInstance(inst), data)
      : isObj(data)
      ? data
      : null;

    if (!isObj(resolvedData)) {
      return res.status(400).json({ message: "Falta data (herramientas) o no se pudo obtener desde la instancia." });
    }

    const { herramientas, trastornoConfigurado } = await resolveHerramientasConfig({
      ejercicioId,
      herramientasRaw,
    });
    const toolKeys = normalizeToolKeys(herramientas);

    /* El estudiante no lo ve, pero el evaluador necesita saber cuál era.
       En sandbox no hay ejercicio en base, así que se acepta el que manda
       el cliente. Fuera del sandbox manda siempre la base: si no, un
       estudiante podría declarar su propio "diagnóstico correcto". */
    if (trastornoConfigurado) {
      resolvedData.trastorno = trastornoConfigurado;
    } else if (esTutorial && String(req.body?.trastorno || "").trim()) {
      resolvedData.trastorno = String(req.body.trastorno).trim();
    }

    if (toolKeys.length === 0) {
      return res.status(400).json({ message: "No hay herramientas habilitadas para evaluar. Verifica la configuración del ejercicio." });
    }

    const prompt = buildHerramientasPrompt({ herramientas, data: resolvedData });

    const raw = await callLLMJsonWithRetry({
      system: "Eres un supervisor clínico experto en evaluación de documentos clínicos. Evalúa la calidad de los instrumentos completados por el estudiante. Devuelve SOLO JSON válido, sin texto adicional.",
      prompt,
      model: process.env.AI_MODEL || "gpt-4.1-mini",
      temperature: 0.2,
    }, 1);

    // Sin `data` no hay con qué verificar las citas ni de dónde sacar el
    // diagnóstico del estudiante: todo el bloque de comparación salía vacío.
    let evaluacionHerramientas = normalizeHerramientasResult(raw, {
      herramientas,
      data: resolvedData,
    });
    evaluacionHerramientas = addLabelsToHerramientasResult(evaluacionHerramientas, { herramientas });

    // Modo tutorial/sandbox: devolver sin persistir
    if (esTutorial) {
      return res.json({
        evaluacionHerramientas,
        esTutorial: true,
        _metaPersistencia: { esTutorial: true, herramientasEvaluadas: toolKeys },
      });
    }

    setHerramientasInInstance(inst, evaluacionHerramientas, fuente, replace);
    await inst.save();

    if (sessionId) {
      const ses = await Session.findById(sessionId);
      if (ses) {
        ses.evaluacionHerramientas = evaluacionHerramientas;
        if (typeof ses.markModified === "function") ses.markModified("evaluacionHerramientas");
        await ses.save();
      }
    }

    return res.json({
      evaluacionHerramientas,
      _metaPersistencia: {
        instanciaId: String(inst._id),
        analisisFuente: inst.analisisFuente || fuente,
        herramientasEvaluadas: toolKeys,
      },
    });
  } catch (err) {
    console.error("❌ Error analizarHerramientas:", err);
    const msg = err?.response?.data?.error?.message || err?.message || "Error interno del servidor";
    return res.status(500).json({ message: msg });
  }
};
