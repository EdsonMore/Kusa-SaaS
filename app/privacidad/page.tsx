import type { Metadata } from "next";
import { CONTACTO, PaginaLegal } from "@/components/pagina-legal";

export const metadata: Metadata = { title: "Política de Privacidad · Kusa" };

export default function Privacidad() {
  return (
    <PaginaLegal titulo="Política de Privacidad">
      <p>
        En Kusa protegemos los datos personales de nuestros usuarios conforme a la Ley N.° 29733, Ley de Protección de Datos
        Personales del Perú, y su Reglamento. Esta Política explica qué datos tratamos, para qué y cuáles son tus derechos.
      </p>

      <h2>1. Datos que recopilamos</h2>
      <ul>
        <li>
          <b>Datos de cuenta:</b> nombre, correo electrónico y contraseña (guardada solo como hash cifrado con bcrypt; nunca en
          texto plano).
        </li>
        <li>
          <b>Datos del negocio:</b> nombre de la bodega, RUC, dirección, productos, precios, stock, ventas y cierres de caja.
        </li>
        <li>
          <b>Datos de clientes finales</b> que decidas registrar en una venta (nombre o razón social y DNI/RUC). Respecto de estos
          datos, tú eres el titular del banco de datos y Kusa actúa como encargado del tratamiento.
        </li>
        <li>
          <b>Imágenes y PDF</b> que subas para escanear listas de productos: se procesan en tu propio navegador y no se guardan en
          nuestros servidores; solo se guardan los productos que confirmes.
        </li>
      </ul>

      <h2>2. Para qué los usamos</h2>
      <ul>
        <li>Prestarte el Servicio: registrar ventas, emitir comprobantes internos, generar reportes e inventario.</li>
        <li>Autenticarte y proteger tu cuenta.</li>
        <li>Darte soporte y comunicarte cambios relevantes del Servicio.</li>
      </ul>
      <p>
        <b>No vendemos ni alquilamos tus datos</b> ni los usamos para publicidad de terceros.
      </p>

      <h2>3. Cómo protegemos tus datos</h2>
      <ul>
        <li>
          Aislamiento por bodega con <b>Row Level Security</b> en la base de datos: cada negocio solo puede ver sus propios datos,
          y los vendedores solo ven sus ventas del día.
        </li>
        <li>Contraseñas con hash, sesiones firmadas y conexiones cifradas (HTTPS) en producción.</li>
        <li>Acceso restringido a la infraestructura y principio de mínimo privilegio.</li>
      </ul>
      <p>
        Ningún sistema es 100% invulnerable; si ocurriera un incidente de seguridad que afecte tus datos, te lo notificaremos y
        actuaremos conforme a la ley.
      </p>

      <h2>4. Con quién los compartimos</h2>
      <p>
        Solo con proveedores necesarios para operar el Servicio (por ejemplo, alojamiento y base de datos), bajo obligaciones de
        confidencialidad, o cuando lo exija una autoridad competente conforme a ley.
      </p>

      <h2>5. Cuánto tiempo los conservamos</h2>
      <p>
        Mientras tu cuenta esté activa. Si la eliminas, borraremos o anonimizaremos tus datos en un plazo razonable, salvo los
        que debamos conservar por obligación legal.
      </p>

      <h2>6. Tus derechos (ARCO)</h2>
      <p>
        Puedes ejercer tus derechos de <b>acceso, rectificación, cancelación y oposición</b> escribiendo a <b>{CONTACTO}</b>.
        Responderemos dentro de los plazos legales. Si consideras que no fueron atendidos, puedes acudir a la Autoridad Nacional
        de Protección de Datos Personales del Ministerio de Justicia y Derechos Humanos.
      </p>

      <h2>7. Cookies</h2>
      <p>
        Usamos solo cookies técnicas necesarias para mantener tu sesión iniciada. No usamos cookies de publicidad ni de rastreo de
        terceros.
      </p>

      <h2>8. Cambios a esta Política</h2>
      <p>Si la modificamos de forma relevante, te avisaremos en la aplicación antes de que el cambio entre en vigor.</p>
    </PaginaLegal>
  );
}
