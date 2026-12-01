import InputNormal from "../../../../components/Ui/Input/Normal";

const Totales = ({ form, setForm }) => {
    const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
    const rows = [...(form.analisis || []), ...(form.gastosOperativos || []), ...(form.gastosAdministrativos || [])];
    const totalSinIgv = round(rows.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0));
    const igv = round(totalSinIgv * 0.18);
    const totalConIgv = round(totalSinIgv + igv);
    return (
        <div className="flex flex-wrap justify-center items-center pt-2">
            <InputNormal
                label="Total sin IGV"
                type="text"
                disabled={true}
                name="totalSinIgv"
                value={totalSinIgv}
                setForm={setForm}
            />
            <InputNormal
                label="IGV"
                type="text"
                disabled={true}
                name="igv"
                value={igv}
                setForm={setForm}
            />
            <InputNormal
                label="Total con IGV"
                type="text"
                disabled={true}
                name="totalConIgv"
                value={totalConIgv}
                setForm={setForm}
            />
        </div>
    );
};

export default Totales;
