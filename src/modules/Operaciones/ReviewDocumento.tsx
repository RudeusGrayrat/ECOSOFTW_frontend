import { useEffect, useState } from "react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import axios from "../../api/axios";
import useSendMessage from "../../components/Ui/Messages/sendMessage";

const ReviewDocumento = ({ rowData, endpoint, reload, permissionApprove, permissionRead }: any) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [observacion, setObservacion] = useState("");
  const [pdfError, setPdfError] = useState(false);
  const sendMessage = useSendMessage();
  const editable = permissionApprove && ["BORRADOR", "REVISADO"].includes(rowData.estado);

  useEffect(() => {
    if (!open || !permissionRead) return;
    let active = true;
    let created = "";
    setUrl("");
    setPdfError(false);
    axios.post(`${endpoint}/${rowData._id}/pdf`, {}, { responseType: "blob" })
      .then(({ data }) => {
        created = URL.createObjectURL(new Blob([data], { type: "application/pdf" }));
        if (active) setUrl(created); else URL.revokeObjectURL(created);
      })
      .catch(() => { if (active) { setPdfError(true); sendMessage("No se pudo generar la vista previa del documento.", "Error"); } });
    return () => { active = false; if (created) URL.revokeObjectURL(created); };
  }, [open, endpoint, rowData._id, permissionRead]);

  const change = async (action: "revisar" | "aprobar" | "observar") => {
    if (action === "observar" && !observacion.trim()) { sendMessage("Escribe la observación antes de devolver el documento.", "Error"); return; }
    setBusy(true);
    try {
      const { data } = await axios.post(`${endpoint}/${rowData._id}/${action}`, action === "observar" ? { observacion: observacion.trim() } : {});
      sendMessage(data.message, data.type || "Correcto");
      setOpen(false);
      await reload();
    } catch (error: any) {
      sendMessage(error?.response?.data?.message || "No se pudo actualizar el documento.", "Error");
    } finally { setBusy(false); }
  };

  return <>
    <Button icon="pi pi-search" data-pr-tooltip="Revisar documento" data-pr-position="top" rounded outlined
      className="text-lime-600! rounded-full mx-1! bg-[#f7f6f6bb] shadow-xl"
      disabled={!permissionRead && !editable} onClick={() => setOpen(true)} />
    <Dialog header={`Revisión · ${rowData.codigo}`} visible={open} onHide={() => { if (!busy) setOpen(false); }}
      style={{ width: "90vw", maxWidth: "1200px" }} modal>
      <p className="mb-3 text-sm text-slate-600">Estado: <strong>{rowData.estado}</strong></p>
      {permissionRead ? (url ? <iframe title="Vista previa del documento" src={url} className="h-[55vh] w-full rounded-lg border border-slate-200" /> : <p className="p-6 text-slate-500">{pdfError ? "No se pudo generar la vista previa. Verifica la plantilla y vuelve a intentarlo." : "Generando vista previa…"}</p>) : <p className="p-4 text-slate-600">Se necesita el permiso VER para consultar el PDF.</p>}
      {(rowData.observacionesRevision || []).length > 0 && <div className="mt-4 max-h-36 overflow-y-auto rounded-lg bg-slate-50 p-3"><h3 className="font-semibold text-slate-700">Historial de observaciones</h3>{rowData.observacionesRevision.map((item: any, index: number) => <p key={item._id || index} className="mt-2 whitespace-pre-wrap text-sm text-slate-600"><strong>{item.usuario?.colaborador || item.usuario?.userName || "Usuario"}:</strong> {item.texto}</p>)}</div>}
      {editable && <label className="mt-4 block text-sm font-semibold text-slate-700">Observación para corregir<textarea value={observacion} maxLength={2000} onChange={(event) => setObservacion(event.target.value)} placeholder="Describe qué debe corregirse en el documento" className="mt-1 block w-full rounded-lg border border-slate-300 p-3 font-normal" /></label>}
      {editable && <div className="mt-4 flex justify-end gap-2">
        <Button label="Observar y devolver" icon="pi pi-exclamation-triangle" severity="warning" outlined disabled={busy || !observacion.trim()} onClick={() => change("observar")} />
        {rowData.estado === "BORRADOR" && <Button label="Marcar revisado" icon="pi pi-check" disabled={busy || !url || !!observacion.trim()} onClick={() => change("revisar")} />}
        {rowData.estado === "REVISADO" && <Button label="Aprobar" icon="pi pi-check" disabled={busy || !url || !!observacion.trim()} onClick={() => change("aprobar")} />}
      </div>}
    </Dialog>
  </>;
};

export default ReviewDocumento;
