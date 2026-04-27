import type Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';

/**
 * Artículos educativos de semilla en español, contextualizados para Colombia.
 * Se insertan solo si la tabla está vacía (idempotente).
 *
 * Validates: Requirements 10.4, 12.5
 */
const SEED_ARTICLES = [
  {
    id: randomUUID(),
    title: 'Cómo identificar mensajes falsos de Nequi y Daviplata',
    threat_type: 'phishing',
    summary: 'Aprende a reconocer los mensajes fraudulentos que suplantan a Nequi y Daviplata para robar tus datos bancarios.',
    content: `El phishing es una de las modalidades de fraude más comunes en Colombia. Los delincuentes envían mensajes por WhatsApp, SMS o correo electrónico haciéndose pasar por Nequi o Daviplata, pidiendo que "verifiques tu cuenta" o "actualices tus datos".

Señales de alerta:
- El mensaje llega de un número desconocido o un correo con dominio sospechoso.
- Te piden ingresar tu contraseña o código de verificación en un enlace.
- El enlace no corresponde al dominio oficial (nequi.com.co o daviplata.com).
- Usan lenguaje urgente como "tu cuenta será bloqueada en 24 horas".

Qué hacer:
- Nunca hagas clic en enlaces de mensajes no solicitados.
- Verifica directamente en la app oficial de Nequi o Daviplata.
- Reporta el mensaje al 018000-912582 (línea de la Policía Nacional).
- Usa CiberGuardian para verificar cualquier enlace sospechoso antes de abrirlo.`,
  },
  {
    id: randomUUID(),
    title: 'Protege tu celular de aplicaciones maliciosas (APK)',
    threat_type: 'malware',
    summary: 'Descubre cómo evitar instalar aplicaciones maliciosas que pueden robar tu información personal y bancaria.',
    content: `El malware móvil es un problema creciente en Colombia. Los delincuentes distribuyen aplicaciones falsas (archivos APK) que imitan apps populares como bancos colombianos, juegos o herramientas de productividad.

Cómo se propaga:
- Por enlaces en grupos de WhatsApp que prometen "apps premium gratis".
- Por páginas web que imitan la Play Store o App Store.
- Por correos electrónicos con archivos adjuntos .apk.

Señales de que tu celular puede estar infectado:
- La batería se agota más rápido de lo normal.
- Aparecen aplicaciones que no instalaste.
- Tu plan de datos se consume rápidamente.
- Recibes cobros no autorizados en tu cuenta bancaria.

Cómo protegerte:
- Instala aplicaciones solo desde Google Play Store o Apple App Store.
- No descargues archivos APK de fuentes desconocidas.
- Mantén tu sistema operativo actualizado.
- Usa CiberGuardian para analizar archivos sospechosos antes de instalarlos.`,
  },
  {
    id: randomUUID(),
    title: 'Qué hacer si tus archivos fueron cifrados por ransomware',
    threat_type: 'ransomware',
    summary: 'Guía paso a paso para actuar si eres víctima de ransomware y cómo prevenir este tipo de ataque.',
    content: `El ransomware es un tipo de software malicioso que cifra tus archivos y pide un rescate (generalmente en criptomonedas) para devolverte el acceso. En Colombia, este tipo de ataque ha afectado tanto a empresas como a personas naturales.

Qué hacer si eres víctima:
- No pagues el rescate. No hay garantía de que recuperarás tus archivos.
- Desconecta el equipo de internet inmediatamente para evitar que se propague.
- Reporta el incidente al CAI Virtual de la Policía Nacional (caivirtual.policia.gov.co).
- Consulta nomoreransom.org para buscar herramientas gratuitas de descifrado.

Cómo prevenir el ransomware:
- Haz copias de seguridad periódicas de tus archivos importantes.
- No abras archivos adjuntos de correos sospechosos.
- Mantén tu antivirus y sistema operativo actualizados.
- Usa CiberGuardian para verificar enlaces y archivos antes de abrirlos.
- Desconfía de correos que dicen ser de la DIAN o entidades gubernamentales pidiendo descargar archivos.`,
  },
  {
    id: randomUUID(),
    title: 'Códigos QR peligrosos: cómo protegerte del QRishing',
    threat_type: 'qrishing',
    summary: 'Conoce la nueva modalidad de fraude con códigos QR falsos y aprende a protegerte.',
    content: `El QRishing es una modalidad de fraude que utiliza códigos QR falsos para redirigirte a sitios web maliciosos. En Colombia, se han detectado casos en restaurantes, parqueaderos y establecimientos comerciales donde los delincuentes pegan códigos QR falsos sobre los originales.

Cómo funciona:
- El delincuente crea un código QR que apunta a un sitio web falso.
- Lo pega sobre el QR legítimo de un establecimiento (menú, pago, WiFi).
- Cuando escaneas el código, te lleva a una página que imita un banco o servicio de pago.
- La página te pide ingresar tus datos bancarios o credenciales.

Cómo protegerte:
- Antes de escanear un QR, verifica que no esté pegado sobre otro código.
- Usa CiberGuardian para analizar la URL del QR antes de abrirla.
- No ingreses datos bancarios en páginas a las que llegaste por un código QR.
- Si el QR te lleva a una página de pago, verifica que el dominio sea el oficial.
- Reporta códigos QR sospechosos al establecimiento y a la Policía Nacional.`,
  },
  {
    id: randomUUID(),
    title: 'Llamadas falsas de la DIAN y PSE: cómo reconocerlas',
    threat_type: 'vishing',
    summary: 'Aprende a identificar las llamadas fraudulentas que suplantan a la DIAN, PSE y otras entidades colombianas.',
    content: `El vishing (voice phishing) es una modalidad de fraude donde los delincuentes te llaman haciéndose pasar por funcionarios de la DIAN, PSE, bancos o empresas de servicios públicos para obtener tu información personal y financiera.

Modalidades más comunes en Colombia:
- "Llamada de la DIAN": te dicen que tienes una deuda tributaria y debes pagar inmediatamente.
- "Verificación de PSE": te piden confirmar una transacción que supuestamente hiciste.
- "Bloqueo de cuenta bancaria": te dicen que tu cuenta será bloqueada si no verificas tus datos.
- "Premio de lotería o concurso": te informan que ganaste un premio y necesitan tus datos para entregarlo.

Señales de alerta:
- Te piden datos como número de cédula, contraseñas o códigos de verificación por teléfono.
- Usan tono urgente y amenazante ("si no paga ahora, será embargado").
- El número de teléfono no corresponde a la entidad que dicen representar.

Qué hacer:
- Nunca compartas datos personales o financieros por teléfono.
- Cuelga y llama directamente a la entidad usando el número oficial.
- Reporta la llamada al 018000-912582 (Policía Nacional).
- Si te enviaron un enlace por SMS durante la llamada, verifícalo con CiberGuardian antes de abrirlo.`,
  },
];


/**
 * Inserta los artículos de semilla en la base de datos si la tabla está vacía.
 * Es idempotente: no inserta duplicados si ya existen artículos.
 */
export function seedArticles(db: import('better-sqlite3').Database): void {
  const count = db.prepare('SELECT COUNT(*) as count FROM articles').get() as { count: number };

  if (count.count > 0) {
    return;
  }

  const insert = db.prepare(`
    INSERT INTO articles (id, title, content, threat_type, summary)
    VALUES (@id, @title, @content, @threat_type, @summary)
  `);

  const insertMany = db.transaction((articles: typeof SEED_ARTICLES) => {
    for (const article of articles) {
      insert.run(article);
    }
  });

  insertMany(SEED_ARTICLES);
}
