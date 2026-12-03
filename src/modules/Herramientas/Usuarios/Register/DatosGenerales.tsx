import InputP from "../../../../components/Ui/Input/InputP";
import InputArchivoConfig from "../../../Calidad/Configuracion/Register/InputArchivoConfig";
import { useAuth } from "../../../../context/AuthContext";

const DatosGenerales = ({ form, setForm, editing = false, disabled = false, onUploadAsset, onDeleteAsset }) => {
    const { user } = useAuth();
    return (
        <div className="flex flex-wrap">
            {user?.rol === "SUPERADMIN" && form.rol !== "SUPERADMIN" && <label className="flex flex-col mx-3 h-20 text-gray-700">Rol
                <select className="mt-1 px-3 py-2 border border-gray-300 rounded-md min-w-56" value={form.rol || "COLABORADOR"} onChange={(event) => setForm((current) => ({ ...current, rol: event.target.value }))}>
                    <option value="COLABORADOR">Colaborador</option><option value="ADMIN">Administrador</option>
                </select>
            </label>}
            <InputP label="Usuario" name="userName" type="text" ancho="w-80!" value={form.userName} setForm={setForm} />
            <InputP label="Colaborador" name="colaborador" type="text" ancho="w-96!" value={form.colaborador} setForm={setForm} />
            <InputP label="Correo Electrónico" name="correoElectronico" type="text" ancho="w-96!" value={form.correoElectronico} setForm={setForm} />
            <InputP label="Puesto" name="puesto" type="text" ancho="w-80!" value={form.puesto} setForm={setForm} />
            <InputP label="Teléfono" name="telefono" type="text" ancho="w-72!" value={form.telefono} setForm={setForm} />
            <InputArchivoConfig label="Foto de usuario" accept=".png,.jpg,.jpeg,image/png,image/jpeg" currentFile={form.photoArchivo?.filename} selectedFile={form.photoFile} disabled={disabled} showUpload={editing} downloadUrl={form._id ? `/herramientas/public/usuarios/${form._id}/foto` : undefined} onSelect={(file) => setForm((current) => ({ ...current, photoFile: file }))} onUpload={() => onUploadAsset?.("foto", form.photoFile)} onDelete={() => form.photoFile ? setForm((current) => ({ ...current, photoFile: null })) : onDeleteAsset?.("foto")} />
            <InputArchivoConfig label="Firma" accept=".png,.jpg,.jpeg,image/png,image/jpeg" currentFile={form.firmaArchivo?.filename} selectedFile={form.firmaFile} disabled={disabled} showUpload={editing} downloadUrl={form._id ? `/herramientas/public/usuarios/${form._id}/firma` : undefined} onSelect={(file) => setForm((current) => ({ ...current, firmaFile: file }))} onUpload={() => onUploadAsset?.("firma", form.firmaFile)} onDelete={() => form.firmaFile ? setForm((current) => ({ ...current, firmaFile: null })) : onDeleteAsset?.("firma")} />
            <InputP label={editing ? "Nueva Contraseña" : "Contraseña"} name="password" type="password" ancho="w-80!" value={form.password} setForm={setForm} />
        </div>
    )
}

export default DatosGenerales;
