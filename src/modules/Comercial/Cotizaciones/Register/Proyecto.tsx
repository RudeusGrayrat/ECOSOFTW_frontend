import { useEffect, useRef, useState } from "react";
import InputP from "../../../../components/Ui/Input/InputP";
import InputNormal from "../../../../components/Ui/Input/Normal";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import axios from "../../../../api/axios";

dayjs.extend(customParseFormat);

const Proyecto = ({ form, setForm }) => {
    const [localForm, setLocalForm] = useState({
        _id: "",
        nombre: "",
        cliente: "",
        servicio: "",
        fechaServicio: "",
        cantidadDeMuestreo: "",
        lugarMuestreo: "",
    });
    const [tiempoDeEntrega, setTiempoDeEntrega] = useState([]);
    const [clienteForAutoComplete, setClienteForAutoComplete] = useState([]);
    const [proyectosForAutoComplete, setProyectosForAutoComplete] = useState([]);
    const [solicitudes, setSolicitudes] = useState([]);
    const [solicitudSeleccionada, setSolicitudSeleccionada] = useState("");
    const clienteInicializadoRef = useRef<string | null>(null);
    const proyectoHidratadoRef = useRef<string | null>(null);
    useEffect(() => {
        axios.get("/comercial/solicitudes-cotizacion").then((response) => setSolicitudes(response.data.data || [])).catch(() => setSolicitudes([]));
    }, []);
    useEffect(() => {
        // Al editar, la cotización llega con proyecto_id poblado desde el
        // listado. Hidratamos el formulario local una sola vez, sin tratarlo
        // como si fuera una nueva selección de cliente.
        const proyecto = typeof form.proyecto_id === "object" ? form.proyecto_id : null;
        if (!proyecto?._id || proyectoHidratadoRef.current === proyecto._id || solicitudSeleccionada) return;

        proyectoHidratadoRef.current = proyecto._id;
        clienteInicializadoRef.current = proyecto.cliente_id?._id || null;
        setLocalForm({
            _id: proyecto._id,
            nombre: proyecto,
            cliente: proyecto.cliente_id || "",
            servicio: proyecto.servicio || form.tipoDeServicio || "",
            fechaServicio: proyecto.fechaServicio ? dayjs(proyecto.fechaServicio).format("YYYY-MM-DD") : "",
            cantidadDeMuestreo: proyecto.cantidadPuntosParametros || "",
            lugarMuestreo: proyecto.lugarMuestreo || "",
        });
        setTiempoDeEntrega(Array.isArray(form.tiempoDeEntrega) ? form.tiempoDeEntrega : []);
    }, [form.proyecto_id, form.tipoDeServicio, form.tiempoDeEntrega, solicitudSeleccionada]);
    const cargarSolicitud = (id) => {
        setSolicitudSeleccionada(id);
        const solicitud = solicitudes.find((item) => item._id === id);
        if (!solicitud) {
            setForm((prev) => ({ ...prev, solicitud_id: undefined }));
            return;
        }
        const cliente = solicitud.cliente_id;
        const proyecto = solicitud.proyecto_id;
        const analisisSolicitados = (solicitud.parametrosSolicitados || [])
            .filter((item) => item.parametro_id?._id)
            .map((item) => ({
                descripcion: item.parametro_id.tipoDeAnalisis || "",
                parametro_id: item.parametro_id,
                precio: Number(item.parametro_id.precio || 0),
                cantidad: Math.max(1, Number(item.cantidadPuntos || 1)),
                subtotal: Number(item.parametro_id.precio || 0) * Math.max(1, Number(item.cantidadPuntos || 1)),
                modalidad: "PROPIO",
                proveedor: "",
            }));
        setLocalForm({ _id: proyecto?._id || "", nombre: proyecto || "", cliente: cliente || "", servicio: (solicitud.servicios || []).join(", "), fechaServicio: solicitud.fechaServicio ? dayjs(solicitud.fechaServicio).format("YYYY-MM-DD") : "", cantidadDeMuestreo: solicitud.cantidadPuntosParametros || proyecto?.cantidadPuntosParametros || "", lugarMuestreo: solicitud.lugarEjecucion || "" });
        setForm((prev) => ({
            ...prev,
            solicitud_id: solicitud._id,
            proyecto_id: proyecto?._id || "",
            tipoDeServicio: (solicitud.servicios || []).join(", "),
            // La solicitud es la fuente de la propuesta inicial. Comercial aún
            // puede ajustar las líneas antes de registrar la cotización.
            analisis: analisisSolicitados.length ? analisisSolicitados : prev.analisis,
            facturacion: {
                razonSocial: solicitud.destinatarioInforme?.razonSocial || cliente?.cliente || "",
                ruc: solicitud.destinatarioInforme?.ruc || cliente?.numeroDocumento || "",
                direccion: cliente?.direccionLegal || "",
                formaPago: prev.facturacion?.formaPago || ""
            }
        }));
    };
    useEffect(() => {
        // Una solicitud trae su propio detalle. No lo sobrescribimos con el
        // resumen histórico del proyecto (que puede ser anterior o vacío).
        if (!solicitudSeleccionada && localForm.nombre && localForm.cliente) {
            const proyectoSeleccionado = localForm.nombre
            setLocalForm((prev) => ({
                ...prev,
                servicio: proyectoSeleccionado.servicio,
                fechaServicio: dayjs(proyectoSeleccionado.fechaServicio, "DD/MM/YYYY").format("YYYY-MM-DD"),
                cantidadDeMuestreo: proyectoSeleccionado.cantidadPuntosParametros || "",
                lugarMuestreo: proyectoSeleccionado.lugarMuestreo,
                _id: proyectoSeleccionado._id
            }));
        }

    }, [localForm.nombre, solicitudSeleccionada]);
    useEffect(() => {
        if (localForm.cliente && !solicitudSeleccionada) {
            const clienteId = localForm.cliente._id || null;
            const cambioCliente = clienteInicializadoRef.current !== null && clienteInicializadoRef.current !== clienteId;
            clienteInicializadoRef.current = clienteId;
            setForm((prev) => ({
                ...prev,
                facturacion: {
                    razonSocial: localForm.cliente.cliente || "",
                    ruc: localForm.cliente.numeroDocumento || "",
                    direccion: localForm.cliente.direccionLegal || "",
                    formaPago: prev.facturacion?.formaPago || "",
                }
            }));
            // Solo una selección posterior de otro cliente invalida el
            // proyecto previo. La hidratación de una cotización en edición y
            // la primera selección deben conservarlo.
            if (!cambioCliente) return;
            setForm((prev) => ({ ...prev, proyecto_id: "" }));
            setLocalForm(prev => ({
                ...prev,
                nombre: "",
                servicio: "",
                fechaServicio: "",
                cantidadDeMuestreo: "",
                lugarMuestreo: "",
                _id: ""
            }));
        }
    }, [localForm.cliente, solicitudSeleccionada]);
    useEffect(() => {
        if (localForm.cliente && localForm.nombre && localForm.servicio && localForm._id) {
            setForm((prev) => ({
                ...prev,
                proyecto_id: localForm._id,
                tiempoDeEntrega: tiempoDeEntrega,
                tipoDeServicio: localForm.servicio
            }));
        }
    }, [
        localForm.cliente,
        localForm.nombre,
        localForm._id,
        localForm.servicio,
        localForm.fechaServicio,
        localForm.cantidadDeMuestreo,
        localForm.lugarMuestreo,
        tiempoDeEntrega
    ]);
    return (
        <div className="flex flex-wrap ">
            <div className="mb-5 w-full rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                <label className="mb-2 block text-sm font-semibold text-emerald-900">Solicitud del cliente</label>
                <select className="w-full rounded-lg border border-emerald-200 bg-white p-3" value={solicitudSeleccionada} onChange={(e) => cargarSolicitud(e.target.value)}>
                    <option value="">Seleccionar una solicitud o cotizar manualmente</option>
                    {solicitudes.map((item) => <option key={item._id} value={item._id}>{item.cliente_id?.cliente} — {item.proyecto_id?.nombre} — {new Date(item.createdAt).toLocaleDateString()}</option>)}
                </select>
                {solicitudSeleccionada && (
                    <div className="mt-3 grid gap-2 rounded-lg border border-emerald-100 bg-white p-3 text-sm text-emerald-900 md:grid-cols-2">
                        <p><strong>Cliente:</strong> {localForm.cliente?.cliente || "-"}</p>
                        <p><strong>Proyecto:</strong> {localForm.nombre?.nombre || "Según cadena de custodia"}</p>
                        <p><strong>Servicio:</strong> {localForm.servicio || "-"}</p>
                        <p><strong>Fecha prevista:</strong> {localForm.fechaServicio || "-"}</p>
                        <p className="md:col-span-2"><strong>Detalle técnico:</strong> {localForm.cantidadDeMuestreo || "Sin parámetros seleccionados; agrega las líneas necesarias."}</p>
                        <p className="md:col-span-2 text-xs text-emerald-700">Los parámetros seleccionados se cargaron como análisis iniciales. Puedes ajustar alcance, precio o ejecución antes de registrar.</p>
                    </div>
                )}
            </div>
            <InputP
                label="Cliente"
                name="cliente"
                ancho="w-96"
                type="autocomplete"
                options={clienteForAutoComplete}
                setOptions={setClienteForAutoComplete}
                fetchData={"/comercial/getClientesPaginacion"}
                otro={false}
                value={localForm.cliente}
                setForm={setLocalForm}
            />
            <InputNormal
                label="Fecha de elaboración"
                name="fechaElaboracion"
                type="date"
                ancho="w-60"
                value={form.fechaElaboracion || ""}
                setForm={setForm}
            />
            <div className="mt-5 w-full border-t border-slate-200 pt-5">
                <h3 className="mb-4 text-lg font-semibold text-slate-700">Informe y facturación</h3>
                <p className="mb-4 text-sm text-slate-500">Se completa desde el cliente seleccionado. Puedes editarlo para esta cotización sin alterar su ficha.</p>
                <div className="flex flex-wrap gap-4">
                    <InputNormal label="Razón social" name="razonSocial" ancho="w-96" value={form.facturacion?.razonSocial || ""} setForm={(next) => setForm((prev) => ({ ...prev, facturacion: { ...prev.facturacion, razonSocial: typeof next === "function" ? next(prev.facturacion).razonSocial : next.razonSocial } }))} />
                    <InputNormal label="RUC / DNI" name="ruc" ancho="w-60" value={form.facturacion?.ruc || ""} setForm={(next) => setForm((prev) => ({ ...prev, facturacion: { ...prev.facturacion, ruc: typeof next === "function" ? next(prev.facturacion).ruc : next.ruc } }))} />
                    <InputNormal label="Dirección" name="direccion" ancho="w-96" value={form.facturacion?.direccion || ""} setForm={(next) => setForm((prev) => ({ ...prev, facturacion: { ...prev.facturacion, direccion: typeof next === "function" ? next(prev.facturacion).direccion : next.direccion } }))} />
                    <InputNormal label="Forma de pago" name="formaPago" ancho="w-96" value={form.facturacion?.formaPago || ""} setForm={(next) => setForm((prev) => ({ ...prev, facturacion: { ...prev.facturacion, formaPago: typeof next === "function" ? next(prev.facturacion).formaPago : next.formaPago } }))} />
                </div>
            </div>
            <InputP
                label="Proyecto"
                name="nombre"
                ancho="w-96"
                type="autocomplete"
                otro={false}
                setOptions={setProyectosForAutoComplete}
                options={proyectosForAutoComplete}
                fetchData={"/comercial/getProyectosPaginacion"}
                extraParams={{ estado: "ACTIVO", cliente: localForm.cliente?._id }}
                value={localForm.nombre}
                setForm={setLocalForm}
            />
            <InputNormal
                label="Servicio"
                name="servicio"
                ancho="w-96"
                value={localForm.servicio}
                setForm={setLocalForm}
            />
            <InputNormal
                label="Fecha de Servicio"
                name="fechaServicio"
                type="date"
                value={localForm.fechaServicio}
                setForm={setLocalForm}
            />
            <InputNormal
                label="Lugar de Muestreo"
                name="lugarMuestreo"
                ancho="w-96"
                value={localForm.lugarMuestreo}
                setForm={setLocalForm}
            />
            <InputP
                label="Detalles del Servicio"
                name="tiempoDeEntrega"
                type="multiSelect"
                options={[
                    "EQUIPOS DE CAMPO", "TRANSPORTE",
                    "INFORME DE ENSAYO", "PERSONAL DE CAMPO",
                    "INFORME DE MONITOREO"]}
                ancho="max-w-[1200px]"
                max={5}
                value={tiempoDeEntrega}
                setForm={setTiempoDeEntrega}
            />
        </div>

    );
}

export default Proyecto;
