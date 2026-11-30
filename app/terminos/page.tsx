import type { Metadata } from "next";
import { CONTACTO, PaginaLegal } from "@/components/pagina-legal";

export const metadata: Metadata = { title: "Términos y Condiciones · Kusa" };

export default function Terminos() {
  return (
    <PaginaLegal titulo="Términos y Condiciones">
      <p>
        Estos Términos regulan el uso de Kusa (“el Servicio”), un software como servicio (SaaS) para la gestión de bodegas y
        pequeños comercios. Al crear una cuenta o usar el Servicio, aceptas estos Términos. Si no estás de acuerdo, no uses el
        Servicio.
      </p>

      <h2>1. Qué es Kusa</h2>
      <p>
        Kusa es una <b>herramienta de gestión</b>: caja (punto de venta), inventario, reportes, cierre de caja y administración de
        vendedores. Kusa no es una entidad financiera, contable ni tributaria, y no presta asesoría legal, contable ni fiscal.
      </p>

      <h2>2. Cuenta y responsabilidades del usuario</h2>
      <ul>
        <li>Debes ser mayor de edad y tener capacidad para contratar en nombre de tu negocio.</li>
        <li>Eres responsable de la veracidad de los datos que registras (productos, precios, RUC, ventas y clientes).</li>
        <li>
          Debes mantener la confidencialidad de tu contraseña y de las cuentas de tus vendedores. Toda actividad realizada con tus
          credenciales se considera hecha por ti.
        </li>
        <li>Debes avisarnos de inmediato si detectas un acceso no autorizado.</li>
      </ul>

      <h2>3. Comprobantes y obligaciones tributarias</h2>
      <p>
        Las boletas y facturas que genera Kusa son <b>representaciones impresas internas</b> y, salvo que se indique expresamente
        lo contrario, <b>no se envían a SUNAT</b> ni sustituyen a los comprobantes electrónicos emitidos por un Operador de
        Servicios Electrónicos (OSE) o por SEE-SOL. El cálculo del IGV (18%) se ofrece como referencia. El cumplimiento de tus
        obligaciones tributarias es exclusivamente tuyo.
      </p>

      <h2>4. Uso permitido</h2>
      <p>Te comprometes a no usar el Servicio para:</p>
      <ul>
        <li>Actividades ilegales, fraudulentas o que infrinjan derechos de terceros.</li>
        <li>Intentar acceder a datos de otras bodegas, vulnerar la seguridad o sobrecargar la plataforma.</li>
        <li>Revender, copiar o hacer ingeniería inversa del Servicio sin autorización escrita.</li>
      </ul>

      <h2>5. Limitación de responsabilidad</h2>
      <p>
        El Servicio se ofrece “tal cual” y “según disponibilidad”. Kusa <b>no se hace responsable por el mal uso</b> de la
        herramienta, por errores en los datos ingresados por el usuario (incluidos los leídos mediante escaneo u OCR, que el
        usuario debe revisar antes de confirmar), por decisiones comerciales tomadas con base en los reportes, ni por pérdidas de
        ventas, ganancias o datos derivadas de causas fuera de nuestro control razonable (cortes de internet, fallas del
        dispositivo del usuario, fuerza mayor). En la medida permitida por la ley, nuestra responsabilidad total se limita al
        monto pagado por el Servicio en los tres (3) meses anteriores al hecho que la origina.
      </p>

      <h2>6. Disponibilidad y cambios</h2>
      <p>
        Hacemos esfuerzos razonables para mantener el Servicio disponible y seguro, pero puede haber interrupciones por
        mantenimiento o causas técnicas. Podemos mejorar, modificar o retirar funcionalidades. Si cambiamos estos Términos de forma
        relevante, te lo comunicaremos en la aplicación; el uso posterior implica aceptación.
      </p>

      <h2>7. Propiedad intelectual y tus datos</h2>
      <p>
        El software, la marca y el diseño de Kusa nos pertenecen. Los datos de tu negocio te pertenecen: nos otorgas solo la
        licencia necesaria para almacenarlos y procesarlos con el fin de prestarte el Servicio, según la{" "}
        <a href="/privacidad" className="font-semibold text-indigo-700 underline underline-offset-4">
          Política de Privacidad
        </a>
        .
      </p>

      <h2>8. Suspensión y baja</h2>
      <p>
        Puedes dejar de usar el Servicio cuando quieras y solicitar la eliminación de tu cuenta. Podemos suspender cuentas que
        incumplan estos Términos o pongan en riesgo la seguridad de la plataforma o de otros usuarios.
      </p>

      <h2>9. Ley aplicable</h2>
      <p>
        Estos Términos se rigen por las leyes de la República del Perú. Cualquier controversia se someterá a los jueces y
        tribunales de Lima, sin perjuicio de los derechos que la normativa de protección al consumidor te reconozca.
      </p>

      <h2>10. Contacto</h2>
      <p>
        Para consultas sobre estos Términos escríbenos a <b>{CONTACTO}</b>.
      </p>
    </PaginaLegal>
  );
}
