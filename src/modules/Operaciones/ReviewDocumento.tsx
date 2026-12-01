import { useEffect, useState } from "react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import axios from "../../api/axios";
import useSendMessage from "../../components/Ui/Messages/sendMessage";

const ReviewDocumento = ({ rowData, endpoint, reload, permissionApprove, permissionRead }: any) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const sendMessage = useSendMessage();
  const editable = permissionApprove && ["BORRADOR", "REVISADO"].includes(rowData.estado);

  useEffect(() => {
    if (!open || !permissionRead) return;
    let active = true;
    let created = "";
    setUrl("");
    axios.post(`${endpoint}/${rowData._id}/pdf`, {}, { responseType: "blob" })
      .then(({ data }) => {
        created = URL.createObjectURL(new Blob([data], { type: "application/pdf" }));
        if (active) setUrl(created); else URL.revokeObjectURL(created);
      })
      .catch(() => { if (active) sendMessage("No se pudo generar la vista previa del documento.", "Error"); });
    return () => { active = false; if (created) URL.revokeObjectURL(created); };
  }, [open, endpoint, rowData._id, permissionRead]);

  const change = async (action: "revisar" | "devolver") => {
    setBusy(true);
    try {
      const { data } = await axios.post(`${endpoint}/${rowData._id}/${action}`);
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
      {permissionRead ? (url ? <iframe title="Vista previa del documento" src={url} className="h-[65vh] w-full rounded-lg border border-slate-200" /> : <p className="p-6 text-slate-500">Generando vista previa…</p>) : <p className="p-4 text-slate-600">Se necesita el permiso VER para consultar el PDF.</p>}
      {editable && <div className="mt-4 flex justify-end gap-2">
        {rowData.estado === "BORRADOR" && <Button label="Marcar revisado" icon="pi pi-check" disabled={busy || !url} onClick={() => change("revisar")} />}
        {rowData.estado === "REVISADO" && <Button label="Devolver a borrador" icon="pi pi-undo" severity="warning" outlined disabled={busy} onClick={() => change("devolver")} />}
      </div>}
    </Dialog>
  </>;
};

export default ReviewDocumento;
