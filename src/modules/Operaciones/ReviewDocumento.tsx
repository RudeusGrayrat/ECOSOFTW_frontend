import { useEffect, useState } from "react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import axios from "../../api/axios";
import useSendMessage from "../../components/Ui/Messages/sendMessage";
import MarcadorPdf, { type Marca } from "./MarcadorPdf";

const ReviewDocumento = ({ rowData, endpoint, reload, permissionApprove, permissionRead }: any) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pdf, setPdf] = useState<ArrayBuffer | null>(null);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [historialIndex, setHistorialIndex] = useState<number | null>(null);
  const [observacion, setObservacion] = useState("");
  const [pdfError, setPdfError] = useState(false);
  const sendMessage = useSendMessage();
  const editable = permissionApprove && ["BORRADOR", "REVISADO"].includes(rowData.estado);

  useEffect(() => {
    if (!open || !permissionRead) return;
    let active = true;
    setPdf(null);
    setMarcas([]);
    setHistorialIndex(null);
    setPdfError(false);
    axios.post(`${endpoint}/${rowData._id}/pdf`, {}, { responseType: "arraybuffer" })
      .then(({ data }) => {
        if (active) setPdf(data);
      })
      .catch(() => { if (active) { setPdfError(true); sendMessage("No se pudo generar la vista previa del documento.", "Error"); } });
    return () => { active = false; };
  }, [open, endpoint, rowData._id, permissionRead]);

  const change = async (action: "revisar" | "aprobar" | "observar") => {
    if (action === "observar" && !observacion.trim() && !marcas.length) { sendMessage("Añade una observación o una marca.", "Error"); return; }
    setBusy(true);
    try {
      const { data } = await axios.post(`${endpoint}/${rowData._id}/${action}`, action === "observar" ? { observacion: observacion.trim(), marcas, revisionContenido: rowData.revisionContenido || 0 } : {});
      sendMessage(data.message, data.type || "Correcto");
      setOpen(false);
      await reload();
    } catch (error: any) {
      sendMessage(error?.response?.data?.message || "No se pudo actualizar el documento.", "Error");
    } finally { setBusy(false); }
  };

  const panelObservaciones = <>
    {(rowData.observacionesRevision || []).length > 0 && <div className="rounded-lg bg-white p-3"><h3 className="font-semibold text-slate-700">Historial de observaciones</h3>{historialIndex !== null && <button type="button" className="mt-2 text-sm text-emerald-700 underline" onClick={() => setHistorialIndex(null)}>Volver a la revisión actual</button>}{rowData.observacionesRevision.map((item: any, index: number) => { const vigente = (item.revisionContenido || 0) === (rowData.revisionContenido || 0); return <div key={item._id || index} className="mt-2 whitespace-pre-wrap text-sm text-slate-600"><strong>{item.usuario?.colaborador || item.usuario?.userName || "Usuario"}:</strong> {item.texto || "Marcas sobre el documento"} {item.marcas?.length > 0 && (vigente ? <button type="button" className="text-emerald-700 underline" onClick={() => setHistorialIndex(index)}>Ver marcas ({item.marcas.length})</button> : <span className="text-amber-700">· Marcas de una versión anterior; el documento fue editado.</span>)}</div>; })}</div>}
    {editable && historialIndex === null && <label className="block text-sm font-semibold text-slate-700">Observación general<textarea value={observacion} maxLength={2000} onChange={(event) => setObservacion(event.target.value)} placeholder="Describe qué debe corregirse" className="mt-1 block w-full rounded-lg border border-slate-300 p-3 font-normal" /></label>}
    {editable && historialIndex === null && <div className="flex flex-wrap justify-end gap-2">
      <Button label="Observar y devolver" icon="pi pi-exclamation-triangle" severity="warning" outlined disabled={busy || (!observacion.trim() && !marcas.length)} onClick={() => change("observar")} />
      {rowData.estado === "BORRADOR" && <Button label="Marcar revisado" icon="pi pi-check" disabled={busy || !pdf || !!observacion.trim() || !!marcas.length} onClick={() => change("revisar")} />}
      {rowData.estado === "REVISADO" && <Button label="Aprobar" icon="pi pi-check" disabled={busy || !pdf || !!observacion.trim() || !!marcas.length} onClick={() => change("aprobar")} />}
    </div>}
  </>;

  return <>
    <Button icon="pi pi-search" data-pr-tooltip="Revisar documento" data-pr-position="top" rounded outlined
      className="text-lime-600! rounded-full mx-1! bg-[#f7f6f6bb] shadow-xl"
      disabled={!permissionRead && !editable} onClick={() => setOpen(true)} />
    <Dialog header={`Revisión · ${rowData.codigo}`} visible={open} onHide={() => { if (!busy) setOpen(false); }}
      style={{ width: "96vw", maxWidth: "1500px" }} modal>
      <p className="mb-3 text-sm text-slate-600">Estado: <strong>{rowData.estado}</strong></p>
      {permissionRead ? (pdf ? <MarcadorPdf pdf={pdf} marcas={historialIndex === null ? marcas : (rowData.observacionesRevision?.[historialIndex]?.marcas || [])} setMarcas={setMarcas} editable={editable && historialIndex === null} sidebar={panelObservaciones} /> : <><p className="p-6 text-slate-500">{pdfError ? "No se pudo generar la vista previa. Verifica la plantilla y vuelve a intentarlo." : "Generando vista previa…"}</p>{pdfError && panelObservaciones}</>) : <><p className="p-4 text-slate-600">Se necesita el permiso VER para consultar el PDF.</p>{panelObservaciones}</>}
    </Dialog>
  </>;
};

export default ReviewDocumento;
