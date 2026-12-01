import { useEffect, useRef, useState } from "react";
import { Column } from "primereact/column";
import axios from "../../api/axios";
import useSendMessage from "../../components/Ui/Messages/sendMessage";
import ReadOrCreate from "../../components/Principal/Principal";
import ListPrincipal from "../../components/Principal/List/List";
import Details from "../../components/Principal/Permissions/View";
import { useAuth } from "../../context/AuthContext";
import { MultiSelect } from "primereact/multiselect";
import Delete from "../../components/Principal/Permissions/Delete";
import Disapprove from "../../components/Principal/Permissions/Disapprove";
import Approve from "../../components/Principal/Permissions/Approve";
import { Button } from "primereact/button";
import ReviewDocumento from "./ReviewDocumento";
import ButtonOk from "../../components/Ui/Button/Buttons";

const field = "min-w-0 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm";
const Principal = ReadOrCreate as any;
const PrincipalList = ListPrincipal as any;
const updateArray = (items: any[], index: number, key: string, value: string) => items.map((item, i) => i === index ? { ...item, [key]: key === "cantidad" ? Number(value) : value } : item);
const userLabel = (user: any) => `${user.colaborador || user.userName}${user.puesto ? ` · ${user.puesto}` : ""}`;
const pdfErrorMessage = async (error: any, endpoint: string) => {
  let payload = error?.response?.data;
  if (payload instanceof Blob) {
    try { payload = JSON.parse(await payload.text()); } catch { payload = null; }
  }
  console.error("[PDF] Falló el documento operativo", { endpoint, status: error?.response?.status, payload });
  return payload?.traceId ? `${payload.message} (Diagnóstico: ${payload.traceId})` : payload?.message || "No se pudo generar el PDF. Verifica la plantilla activa.";
};

const ConsideracionesMonitoreo = ({ form, setForm, kind }: any) => {
  const value = form.consideracionesMonitoreo || {};
  const update = (changes: any) => setForm({ ...form, consideracionesMonitoreo: { ...value, ...changes } });
  const checks = [
    ["ingresoCamioneta", "Ingreso de camioneta"],
    ["grupoElectrogeno", "Grupo electrógeno"],
    ["seguridadCliente", "Seguridad proporcionada por el cliente"],
    ["seguridadEcology", "Seguridad proporcionada por Ecology"],
    ["puntoEnergia", "Punto de energía disponible"],
    ["personalCaminando", "Personal debe ingresar caminando"],
  ];
  return <section className="mb-6 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
    <h3 className="font-semibold text-amber-950">Consideraciones para el monitoreo</h3>
    <p className="mt-1 text-sm text-amber-900/75">{kind === "orden" ? "Copia de trabajo de la Orden Interna. Editarla no modifica el Plan." : "Confirma las condiciones reales antes de emitir el documento."}</p>
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <fieldset><legend className="mb-2 text-sm font-medium">¿Existe disponibilidad del lugar?</legend><div className="flex gap-4 text-sm"><label className="flex cursor-pointer items-center gap-2"><input type="radio" name="disponibilidadLugar" checked={value.disponibilidadLugar === "SI"} onChange={() => update({ disponibilidadLugar: "SI" })} /> Sí</label><label className="flex cursor-pointer items-center gap-2"><input type="radio" name="disponibilidadLugar" checked={value.disponibilidadLugar === "NO"} onChange={() => update({ disponibilidadLugar: "NO" })} /> No</label></div></fieldset>
      <div className="grid gap-2">{checks.map(([key, label]) => <label key={key} className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(value[key])} onChange={(event) => update({ [key]: event.target.checked })} /> {label}</label>)}</div>
      <label className="md:col-span-2">Observaciones específicas<textarea className={field} value={value.observaciones || ""} onChange={(event) => update({ observaciones: event.target.value })} placeholder="Precisiones operativas para el monitoreo" /></label>
    </div>
  </section>;
};

const Contexto = ({ form, setForm, kind }: any) => <>
  <div className="mb-6 grid gap-4 md:grid-cols-2">
    <label>Razón social<input className={field} value={form.cliente?.razonSocial || ""} onChange={(e) => setForm({ ...form, cliente: { ...form.cliente, razonSocial: e.target.value.toUpperCase() } })} /></label>
    <label>RUC / DNI<input className={field} value={form.cliente?.ruc || ""} onChange={(e) => setForm({ ...form, cliente: { ...form.cliente, ruc: e.target.value } })} /></label>
    <label>Contacto<input className={field} value={form.cliente?.contacto || ""} onChange={(e) => setForm({ ...form, cliente: { ...form.cliente, contacto: e.target.value } })} /></label>
    <label>Teléfono<input className={field} value={form.cliente?.telefono || ""} onChange={(e) => setForm({ ...form, cliente: { ...form.cliente, telefono: e.target.value } })} /></label>
    <label className="md:col-span-2">Correo<input type="email" className={field} value={form.cliente?.correo || ""} onChange={(e) => setForm({ ...form, cliente: { ...form.cliente, correo: e.target.value } })} /></label>
    <label className="md:col-span-2">Dirección legal<input className={field} value={form.cliente?.direccion || ""} onChange={(e) => setForm({ ...form, cliente: { ...form.cliente, direccion: e.target.value } })} /></label>
    <label>Proyecto<input className={field} value={form.proyecto?.nombre || ""} onChange={(e) => setForm({ ...form, proyecto: { ...form.proyecto, nombre: e.target.value } })} /></label>
    <label>Planta<input className={field} value={form.proyecto?.planta || ""} onChange={(e) => setForm({ ...form, proyecto: { ...form.proyecto, planta: e.target.value } })} /></label>
    <label>Fecha de elaboración<input type="date" className={field} value={form.fechaElaboracion ? new Date(form.fechaElaboracion).toISOString().slice(0, 10) : ""} onChange={(e) => setForm({ ...form, fechaElaboracion: e.target.value })} /></label>
    <label>Lugar de monitoreo<input className={field} value={form.proyecto?.lugarEjecucion || ""} onChange={(e) => setForm({ ...form, proyecto: { ...form.proyecto, lugarEjecucion: e.target.value } })} /></label>
    <label>Fecha de servicio<input type="date" className={field} value={form.proyecto?.fechaServicio ? new Date(form.proyecto.fechaServicio).toISOString().slice(0, 10) : ""} onChange={(e) => setForm({ ...form, proyecto: { ...form.proyecto, fechaServicio: e.target.value }, programacion: { ...(form.programacion || {}), fechaInicio: e.target.value, fechaFin: form.programacion?.fechaFin || e.target.value } })} /></label>
    <label className="md:col-span-2">Condiciones de ingreso<textarea className={field} value={form.condicionesIngreso || ""} onChange={(e) => setForm({ ...form, condicionesIngreso: e.target.value })} /></label>
    <label>Trabajo de alto riesgo<input className={field} value={form.trabajoAltoRiesgo || ""} onChange={(e) => setForm({ ...form, trabajoAltoRiesgo: e.target.value })} /></label>
    <label>Accesibilidad<textarea className={field} value={form.accesibilidadPuntos || ""} onChange={(e) => setForm({ ...form, accesibilidadPuntos: e.target.value })} /></label>
    <label className="md:col-span-2">Observaciones generales del documento<textarea className={field} value={form.observacionesGenerales || ""} onChange={(e) => setForm({ ...form, observacionesGenerales: e.target.value })} placeholder="Indicaciones adicionales que deban figurar en el Plan" /></label>
  </div>
  <ConsideracionesMonitoreo form={form} setForm={setForm} kind={kind} />
  <section className="mb-6"><div className="mb-2 flex items-center justify-between"><div><h3 className="font-semibold">Estaciones de monitoreo</h3><p className="text-xs text-slate-500">Confirma coordenadas, zona UTM y datum antes de emitir el documento.</p></div><button type="button" onClick={() => setForm({ ...form, estaciones: [...(form.estaciones || []), { codigo: "", este: "", norte: "", descripcion: "", zonaUTM: "", datum: "" }] })} className="rounded-lg border border-emerald-700 px-3 py-1.5 text-sm font-semibold text-emerald-800">Añadir estación</button></div>{!(form.estaciones || []).length && <p className="text-sm text-slate-500">No hay estaciones registradas todavía.</p>}{(form.estaciones || []).map((station: any, index: number) => <div className="mb-2 grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-2 md:grid-cols-4" key={index}>{[["codigo", "Código"], ["este", "Este"], ["norte", "Norte"], ["descripcion", "Descripción"], ["zonaUTM", "Zona UTM (ej. 18S)"], ["datum", "Datum (ej. WGS84)"]].map(([key, label]) => <input key={key} className={field} placeholder={label} value={station[key] || ""} onChange={(e) => setForm({ ...form, estaciones: updateArray(form.estaciones, index, key, e.target.value) })} />)}<button type="button" onClick={() => setForm({ ...form, estaciones: form.estaciones.filter((_: any, i: number) => i !== index) })} className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-600">Quitar estación</button></div>)}</section>
</>;

const Editor = ({ item, kind, onClose, onSaved, creating = false, sourceId = "" }: any) => {
  const [form, setForm] = useState(item); const sendMessage = useSendMessage();
  useEffect(() => { if (creating) setForm(item); }, [item, creating]);
  const [usuarios, setUsuarios] = useState<any[]>([]); const [recursos, setRecursos] = useState<any[]>([]); const [personalExterno, setPersonalExterno] = useState(""); const { user } = useAuth() as any;
  useEffect(() => { if (kind === "plan") { axios.get("/herramientas/getUsuariosPaginacion", { params: { limit: 200 } }).then((response) => setUsuarios((response.data.data || []).filter((user: any) => user.estado === "ACTIVO"))); axios.get("/operaciones/recursos-operativos", { params: { limit: 100 } }).then((response) => setRecursos((response.data.data || []).filter((resource: any) => resource.estado === "DISPONIBLE"))); } }, [kind]);
  const dateInput = (value: any) => value ? new Date(value).toISOString().slice(0, 10) : "";
  const schedule = form.programacion || {};
  const updateSchedule = (changes: any) => setForm({ ...form, programacion: { ...schedule, ...changes } });
  const userOptions = usuarios.map((person) => ({ label: userLabel(person), value: person._id }));
  const addExternalPerson = () => { const name = personalExterno.trim(); if (!name) return; if ((schedule.personalExterno || []).includes(name)) return setPersonalExterno(""); updateSchedule({ personalExterno: [...(schedule.personalExterno || []), name] }); setPersonalExterno(""); };
  const save = async () => { try { if (creating && !sourceId) { sendMessage("Selecciona el documento de origen y espera a que se cargue.", "Error"); return; } const payload = kind === "plan" ? { ...form, analistaOperaciones: form.analistaOperaciones?._id || form.analistaOperaciones || null, elaboradoPor: form.elaboradoPor?._id || form.elaboradoPor || null } : form; const endpoint = creating ? (kind === "plan" ? `/operaciones/planes-trabajo/desde-cotizacion/${sourceId}` : `/operaciones/ordenes-internas/desde-plan/${sourceId}`) : (kind === "plan" ? `/operaciones/planes-trabajo/${item._id}` : `/operaciones/ordenes-internas/${item._id}`); const response = creating ? await axios.post(endpoint, { ...payload, creadoPor: user?._id }) : await axios.patch(endpoint, { ...payload, actualizadoPor: user?._id }); sendMessage(response.data.message, "Correcto"); onSaved(response.data.data); onClose(); } catch (error: any) { sendMessage(error?.response?.data?.message || "No se pudo guardar", "Error"); } };
  return <div className={creating ? "mx-auto max-w-6xl rounded-2xl bg-white p-6 shadow-lg" : "fixed inset-0 z-50 overflow-y-auto bg-slate-950/35 p-4"}><div className={creating ? "" : "mx-auto my-6 max-w-5xl rounded-2xl bg-white p-6 shadow-2xl"}><div className="mb-6 flex items-center justify-between"><div><h2 className="text-xl font-bold">{creating ? `Registrar ${kind === "plan" ? "Plan de Monitoreo" : "Orden Interna"}` : `Editar ${kind === "plan" ? "Plan de Monitoreo" : "Orden Interna"}`}</h2>{creating && <p className="mt-1 text-sm text-slate-500">Los datos fueron importados como propuesta. Revísalos y completa la planificación antes de registrar.</p>}</div><button onClick={onClose}>{creating ? "Cancelar" : "Cerrar"}</button></div>
    {kind === "plan" && <><div className="mb-6 grid gap-4 md:grid-cols-2"><label>Analista de Operaciones<select className={field} value={form.analistaOperaciones?._id || form.analistaOperaciones || ""} onChange={(e) => setForm({ ...form, analistaOperaciones: e.target.value || null, analistaOperacionesManual: e.target.value ? "" : form.analistaOperacionesManual })}><option value="">Seleccionar analista registrado</option>{usuarios.map((user) => <option key={user._id} value={user._id}>{userLabel(user)}</option>)}</select><span className="mt-1 block text-xs text-slate-500">La lista muestra el puesto para identificar al responsable.</span></label><label>Analista no registrado<input className={field} placeholder="Nombre manual, si corresponde" value={form.analistaOperacionesManual || ""} onChange={(e) => setForm({ ...form, analistaOperacionesManual: e.target.value, analistaOperaciones: e.target.value.trim() ? null : form.analistaOperaciones })} /></label><p className="self-center text-sm text-slate-500">Elaborado por: usuario que registra el documento.</p></div>
      <section className="mb-6 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4"><h3 className="mb-1 font-semibold text-emerald-900">Programación operativa</h3><p className="mb-4 text-xs text-emerald-900/70">Selecciona personal registrado mediante búsqueda; agrega solo por excepción nombres externos.</p><div className="grid gap-4 md:grid-cols-2"><label>Fecha de inicio<input type="date" className={field} value={dateInput(schedule.fechaInicio || form.proyecto?.fechaServicio)} onChange={(e) => updateSchedule({ fechaInicio: e.target.value, fechaFin: schedule.fechaFin || e.target.value })} /></label><label>Fecha final<input type="date" className={field} value={dateInput(schedule.fechaFin || schedule.fechaInicio || form.proyecto?.fechaServicio)} onChange={(e) => updateSchedule({ fechaFin: e.target.value })} /></label><label>Hora de inicio<input type="time" className={field} value={schedule.horaInicio || ""} onChange={(e) => updateSchedule({ horaInicio: e.target.value })} /></label><label>Hora final<input type="time" className={field} value={schedule.horaFin || ""} onChange={(e) => updateSchedule({ horaFin: e.target.value })} /></label><label>Estado operativo<select className={field} value={schedule.estadoOperacion || "PROGRAMADO"} onChange={(e) => updateSchedule({ estadoOperacion: e.target.value })}>{["PROGRAMADO", "EN_CAMPO", "FINALIZADO", "REPROGRAMADO"].map((value) => <option key={value}>{value}</option>)}</select></label><label>Personal asignado<MultiSelect className="w-full" value={(schedule.personal || []).map((person: any) => person._id || person)} onChange={(event) => updateSchedule({ personal: event.value || [] })} options={userOptions} filter display="chip" maxSelectedLabels={2} selectedItemsLabel="{0} personas asignadas" placeholder="Buscar y agregar personal" /></label><div className="md:col-span-2"><label>Personal externo (opcional)</label><div className="mt-1 flex gap-2"><input className={field} value={personalExterno} placeholder="Nombre del apoyo no registrado" onChange={(event) => setPersonalExterno(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addExternalPerson(); } }} /><button type="button" onClick={addExternalPerson} className="rounded-lg border border-emerald-700 px-4 text-sm font-semibold text-emerald-800">Agregar</button></div>{(schedule.personalExterno || []).length > 0 && <div className="mt-2 flex flex-wrap gap-2">{schedule.personalExterno.map((name: string) => <button type="button" key={name} onClick={() => updateSchedule({ personalExterno: schedule.personalExterno.filter((current: string) => current !== name) })} className="rounded-full bg-white px-3 py-1 text-sm text-slate-700 shadow-sm">{name} ×</button>)}</div>}</div><label>Equipos asignados<MultiSelect className="w-full" value={(schedule.equipos || []).map((resource: any) => resource._id || resource)} onChange={(event) => updateSchedule({ equipos: event.value || [] })} options={recursos.filter((resource) => resource.tipo === "EQUIPO").map((resource) => ({ label: `${resource.codigo} · ${resource.nombre}`, value: resource._id }))} filter display="chip" maxSelectedLabels={2} selectedItemsLabel="{0} equipos asignados" placeholder="Buscar y agregar equipos" /></label><label>Vehículo<select className={field} value={schedule.vehiculo?._id || schedule.vehiculo || ""} onChange={(e) => updateSchedule({ vehiculo: e.target.value || null })}><option value="">Sin vehículo asignado</option>{recursos.filter((resource) => resource.tipo === "VEHICULO").map((resource) => <option key={resource._id} value={resource._id}>{resource.codigo} · {resource.nombre}</option>)}</select></label><label className="md:col-span-2">Motivo / observaciones<textarea className={field} value={schedule.observaciones || ""} onChange={(e) => updateSchedule({ observaciones: e.target.value })} /></label></div></section></>}
    <Contexto form={form} setForm={setForm} kind={kind} />
    <section className="rounded-xl border border-slate-200 p-4"><div className="mb-3 flex items-center justify-between"><div><h3 className="font-semibold">Monitoreo - Emisión de Informe</h3><p className="text-xs text-slate-500">{kind === "orden" ? "Solo se envían los ítems tercerizados y su laboratorio responsable." : "Información técnica importada de la cotización; revísala y complétala si corresponde."}</p></div><button type="button" onClick={() => setForm({ ...form, items: [...(form.items || []), { matriz: "", parametro: "", metodologia: "", cantidad: 1, acreditacion: "", laboratorio: "" }] })} className="rounded-lg border border-emerald-700 px-3 py-1.5 text-sm font-semibold text-emerald-800">Añadir ítem</button></div><div className="space-y-3">{(form.items || []).map((row: any, index: number) => <div className={`grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 ${kind === "orden" ? "md:grid-cols-3" : "md:grid-cols-3"}`} key={index}><input className={field} placeholder="Matriz" value={row.matriz || ""} onChange={(e) => setForm({ ...form, items: updateArray(form.items, index, "matriz", e.target.value) })} /><input className={field} placeholder="Parámetro / paquete" value={row.parametro || ""} onChange={(e) => setForm({ ...form, items: updateArray(form.items, index, "parametro", e.target.value) })} /><input className={field} placeholder="Metodología" value={row.metodologia || ""} onChange={(e) => setForm({ ...form, items: updateArray(form.items, index, "metodologia", e.target.value) })} /><input className={field} placeholder="Acreditación" value={row.acreditacion || ""} onChange={(e) => setForm({ ...form, items: updateArray(form.items, index, "acreditacion", e.target.value) })} /><input className={field} aria-label="Cantidad" placeholder="Cantidad" type="number" min="0" value={row.cantidad || 0} onChange={(e) => setForm({ ...form, items: updateArray(form.items, index, "cantidad", e.target.value) })} />{kind === "orden" && <input className={field} placeholder="Laboratorio" value={row.laboratorio || ""} onChange={(e) => setForm({ ...form, items: updateArray(form.items, index, "laboratorio", e.target.value) })} />}<button type="button" onClick={() => setForm({ ...form, items: form.items.filter((_: any, i: number) => i !== index) })} className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-600">Quitar</button></div>)}</div></section>
    <div className="mt-6 flex justify-end gap-3"><button className="rounded-lg px-4 py-2" onClick={onClose}>{creating ? "Limpiar" : "Cancelar"}</button><button disabled={creating && !sourceId} title={creating && !sourceId ? "Selecciona primero el documento de origen" : ""} className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" onClick={save}>{creating ? `Registrar ${kind === "plan" ? "Plan" : "Orden"}` : "Guardar cambios"}</button></div>
  </div></div>;
};

const ViewDocumento = ({ selected, setShowDetail, kind }: any) => {
  const [pdfUrl, setPdfUrl] = useState(""); const [loading, setLoading] = useState(false); const sendMessage = useSendMessage();
  const generarPdf = async () => { setLoading(true); const endpoint = kind === "plan" ? `/operaciones/planes-trabajo/${selected._id}/pdf` : `/operaciones/ordenes-internas/${selected._id}/pdf`; try { console.info("[PDF] Solicitando documento operativo", { endpoint, kind, documentId: selected._id }); const response = await axios.post(endpoint, {}, { responseType: "blob" }); const url = URL.createObjectURL(new Blob([response.data], { type: "application/pdf" })); setPdfUrl((previous) => { if (previous) URL.revokeObjectURL(previous); return url; }); console.info("[PDF] Documento operativo generado", { kind, documentId: selected._id, bytes: response.data?.size }); } catch (error: any) { sendMessage(await pdfErrorMessage(error, endpoint), "Error"); } finally { setLoading(false); } };
  useEffect(() => { if (selected?._id) generarPdf(); }, [selected?._id, kind]);
  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);
  return <Details setShowDetail={setShowDetail} title={kind === "plan" ? "Detalle del Plan de Monitoreo" : "Detalle de la Orden Interna"}>
    <div className="flex flex-col gap-4 p-[2%]">
      <div><h2 className="mb-1 text-2xl font-semibold">{selected?.codigo}</h2><p className="text-sm text-slate-500">{kind === "plan" ? "Plan de Monitoreo" : "Orden Interna"} · {selected?.estado}</p></div>
      <div className="grid gap-3 rounded-xl bg-white p-4 text-sm md:grid-cols-2">
        <p><strong>Proyecto:</strong> {selected?.proyecto?.nombre || "—"}</p><p><strong>Planta:</strong> {selected?.proyecto?.planta || "—"}</p>
        <p><strong>Elaborado por:</strong> {selected?.elaboradoPor?.colaborador || selected?.creadoPor?.colaborador || "—"}</p>
        <p><strong>Revisado por:</strong> {selected?.revisadoPor?.colaborador || "—"}</p><p><strong>Aprobado por:</strong> {selected?.aprobadoPor?.colaborador || "—"}</p>
        <p><strong>Ítems:</strong> {selected?.items?.length || 0}</p>
      </div>
      {(selected?.observacionesRevision || []).length > 0 && <div className="rounded-xl bg-amber-50 p-4 text-sm"><strong>Observaciones de revisión</strong>{selected.observacionesRevision.map((entry: any, index: number) => <p className="mt-2 whitespace-pre-wrap" key={entry._id || index}><b>{entry.usuario?.colaborador || entry.usuario?.userName || "Usuario"}:</b> {entry.texto}</p>)}</div>}
      {loading && <p className="text-slate-500">Generando PDF…</p>}
      {!loading && pdfUrl && <><div className="flex flex-wrap gap-3"><ButtonOk type="ok" onClick={() => window.open(pdfUrl, "_blank")}>Ver PDF</ButtonOk><a href={pdfUrl} download={`${selected?.codigo || "documento"}.pdf`} className="rounded-lg border border-emerald-700 px-4 py-2 font-semibold text-emerald-800">Descargar PDF</a></div><iframe className="min-h-[520px] w-full rounded-lg border" title="Vista previa del documento" src={pdfUrl} /></>}
      {!loading && !pdfUrl && <ButtonOk type="ok" onClick={generarPdf}>Reintentar PDF</ButtonOk>}
    </div>
  </Details>;
};

const Creator = ({ kind }: { kind: "plan" | "orden" }) => {
  const emptyDraft = () => ({ cliente: {}, proyecto: {}, condicionesIngreso: "", trabajoAltoRiesgo: "", accesibilidadPuntos: "", observacionesGenerales: "", consideracionesMonitoreo: {}, estaciones: [], items: [], programacion: { estadoOperacion: "PROGRAMADO", personal: [], equipos: [] } });
  const [options, setOptions] = useState<any[]>([]); const [selected, setSelected] = useState(""); const [draft, setDraft] = useState<any>(() => emptyDraft()); const [loadingDraft, setLoadingDraft] = useState(false); const { user } = useAuth() as any; const sendMessage = useSendMessage(); const requestId = useRef(0);
  useEffect(() => { const endpoint = kind === "plan" ? "/comercial/getCotizacionesPaginacion" : "/operaciones/planes-trabajo"; axios.get(endpoint, { params: { page: 0, limit: 100 } }).then((response) => setOptions((response.data.data || []).filter((item: any) => kind === "plan" ? item.estado === "APROBADO" : true))); }, [kind]);
  const loadDraft = async (sourceId: string) => { const id = ++requestId.current; setSelected(""); setDraft(emptyDraft()); if (!sourceId) { setLoadingDraft(false); return; } try { setLoadingDraft(true); const endpoint = kind === "plan" ? `/operaciones/planes-trabajo/previsualizar/${sourceId}` : `/operaciones/ordenes-internas/previsualizar/${sourceId}`; const response = await axios.get(endpoint, { params: { creadoPor: user?._id } }); if (id !== requestId.current) return; setDraft(response.data.data); setSelected(sourceId); } catch (error: any) { if (id === requestId.current) sendMessage(error?.response?.data?.message || "No se pudo cargar la información", "Error"); } finally { if (id === requestId.current) setLoadingDraft(false); } };
  const label = kind === "plan" ? "Cotización aprobada" : "Plan de Monitoreo";
  return <div className="min-w-0 w-full"><section className="mx-auto mb-5 max-w-6xl rounded-xl border border-emerald-100 bg-emerald-50/50 p-4"><h2 className="font-semibold text-emerald-950">Datos de origen</h2><p className="mt-1 text-sm text-emerald-900/75">Selecciona la fuente para autocompletar esta ficha. Podrás modificar cualquier dato antes de registrarla.</p><label className="mt-3 block text-sm font-medium">{label}<select className={`${field} mt-1`} value={selected} onChange={(e) => loadDraft(e.target.value)}><option value="">Seleccionar</option>{options.map((item) => <option value={item._id} key={item._id}>{item.codigo || item.correlativaVisible}</option>)}</select></label>{loadingDraft && <p className="mt-2 text-sm text-emerald-800">Cargando datos de origen…</p>}</section>{!selected && !loadingDraft && <p role="status" className="mx-auto mb-4 max-w-6xl rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Selecciona {kind === "plan" ? "una cotización aprobada" : "un plan de monitoreo"} para cargar y habilitar la ficha.</p>}<fieldset disabled={!selected || loadingDraft} className="min-w-0 w-full disabled:opacity-60"><Editor item={draft} kind={kind} creating sourceId={selected} onClose={() => { setSelected(""); setDraft(emptyDraft()); }} onSaved={() => { setSelected(""); setDraft(emptyDraft()); }} /></fieldset></div>;
};

const RestoreAction = ({ row, endpoint, reload }: any) => {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const sendMessage = useSendMessage();
  const run = async () => {
    setBusy(true);
    try { const { data } = await axios.post(`${endpoint}/${row._id}/restablecer`); sendMessage(data.message, "Correcto"); setOpen(false); await reload(); }
    catch (error: any) { sendMessage(error?.response?.data?.message || "No se pudo completar la acción", "Error"); }
    finally { setBusy(false); }
  };
  return <><Button icon="pi pi-replay" rounded outlined data-pr-tooltip="Restablecer borrador" data-pr-position="top" className="text-blue-600! rounded-full mx-1! bg-[#f7f6f6bb] shadow-xl" onClick={() => setOpen(true)} />{open && <Approve setShowApprove={setOpen} onclick={run} deshabilitar={busy} tipo="RESTABLECER COMO BORRADOR" />}</>;
};

const ListDocumentos = ({ kind, permissionEdit, permissionRead, permissionDelete, permissionDisapprove, permissionApprove, permissionCreate }: any) => {
  const endpoint = kind === "plan" ? "/operaciones/planes-trabajo" : "/operaciones/ordenes-internas";
  const fetchData = async (page = 0, limit = 10, search = "") => { const response = await axios.get(endpoint, { params: { page, limit, search } }); return { data: response.data.data || [], total: response.data.total || 0 }; };
  const EditItem = (props: any) => <Editor item={props.selected} kind={kind} onClose={() => props.setShowEdit(false)} onSaved={props.reload} />;
  const DetailItem = (props: any) => <ViewDocumento {...props} kind={kind} />;
  const ApproveItem = ({ selected, setShowApprove, reload }: any) => {
    const [busy, setBusy] = useState(false);
    const sendMessage = useSendMessage();
    const run = async () => {
      setBusy(true);
      try { const { data } = await axios.post(`${endpoint}/${selected._id}/aprobar`); sendMessage(data.message, data.type || "Correcto"); setShowApprove(false); await reload(); }
      catch (error: any) { sendMessage(error?.response?.data?.message || "No se pudo aprobar el documento.", "Error"); }
      finally { setBusy(false); }
    };
    return <Approve setShowApprove={setShowApprove} onclick={run} deshabilitar={busy} tipo="APROBAR DOCUMENTO REVISADO" />;
  };
  const DeleteItem = ({ selected, setShowDelete, reload }: any) => { const sendMessage = useSendMessage(); const [busy, setBusy] = useState(false); const run = async () => { setBusy(true); try { const { data } = await axios.delete(`${endpoint}/${selected._id}`); sendMessage(data.message, "Correcto"); setShowDelete(false); await reload(); } catch (error: any) { sendMessage(error?.response?.data?.message || "No se pudo eliminar", "Error"); } finally { setBusy(false); } }; return <Delete setShowDelete={setShowDelete} onclick={run} deshabilitar={busy} message={`¿Eliminar definitivamente ${selected.codigo} (${selected.estado})? Se perderán sus observaciones e historial. Esta acción no se puede deshacer.`} />; };
  const DisapproveItem = ({ selected, setShowDisapprove, reload }: any) => { const sendMessage = useSendMessage(); const [busy, setBusy] = useState(false); const run = async () => { setBusy(true); try { const { data } = await axios.post(`${endpoint}/${selected._id}/anular`); sendMessage(data.message, "Correcto"); setShowDisapprove(false); await reload(); } catch (error: any) { sendMessage(error?.response?.data?.message || "No se pudo anular", "Error"); } finally { setBusy(false); } }; return <Disapprove setShowDisapprove={setShowDisapprove} onclick={run} deshabilitar={busy} tipo="ANULAR este documento" />; };
  return <PrincipalList permissionEdit={permissionEdit} permissionRead={permissionRead} permissionApprove={permissionApprove} permissionDelete={permissionDelete} permissionDisapprove={permissionDisapprove} canApprove={(row: any) => row.estado === "REVISADO"} canEdit={(row: any) => row.estado === "BORRADOR"} canDelete={() => true} ApproveItem={ApproveItem} DeleteItem={DeleteItem} DisapproveItem={DisapproveItem} ExtraActions={({ rowData, reload }: any) => <>{(permissionRead || permissionApprove) && <ReviewDocumento rowData={rowData} endpoint={endpoint} reload={reload} permissionApprove={permissionApprove} permissionRead={permissionRead} />}{permissionCreate && rowData.estado === "ANULADO" && <RestoreAction row={rowData} endpoint={endpoint} reload={reload} />}</>} EditItem={EditItem} DetailItem={DetailItem} fetchData={fetchData} title={`operaciones_${kind}`}><Column field="codigo" header="Código" style={{ paddingLeft: "60px" }} /><Column field="proyecto.nombre" header="Proyecto" /><Column field="estado" header="Estado" /><Column body={(row: any) => row.items?.length || 0} header="Ítems" /></PrincipalList>;
};

export const PlanesTrabajo = () => <Principal ItemList={(props: any) => <ListDocumentos {...props} kind="plan" />} ItemRegister={() => <Creator kind="plan" />} submodule="PLANES DE TRABAJO" />;
export const OrdenesInternas = () => <Principal ItemList={(props: any) => <ListDocumentos {...props} kind="orden" />} ItemRegister={() => <Creator kind="orden" />} submodule="ORDENES INTERNAS" />;
