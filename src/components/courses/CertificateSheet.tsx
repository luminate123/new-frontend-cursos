'use client';

import { useEffect, useState } from 'react';
import { Great_Vibes, Montserrat } from 'next/font/google';
import type { CertificateType } from '@/lib/api/certificates';

const script = Great_Vibes({ weight: '400', subsets: ['latin'] });
const sans = Montserrat({ weight: ['500', '700', '800'], subsets: ['latin'] });

interface CertificateSheetProps {
  code: string;
  studentName: string;
  courseTitle: string;
  academicHours: number;
  competencies: string[];
  type: CertificateType;
  issuedAt: string;
  verifyUrl: string;
  revokedAt?: string | null;
}

/** Reduce la letra de textos largos para que no se salgan de su zona. */
const fit = (base: number, text: string, maxChars: number) =>
  `${Math.min(base, (base * maxChars) / Math.max(text.length, 1))}cqi`;

/**
 * Certificado KORE sobre la plantilla oficial (public/certificado-plantilla.jpg,
 * 1491×1055, A4 horizontal). Solo se escriben encima los datos variables; las
 * posiciones son porcentajes de esa imagen y las letras van en cqi para que
 * todo escale junto con ella, en pantalla y al imprimir.
 *
 * ponytail: la plantilla se obtuvo borrando los textos del diseño original.
 * Si diseño entrega el fondo sin textos y en mayor resolución, solo se
 * reemplaza el archivo. El subtítulo «de aprobación» es parte de la imagen.
 */
export function CertificateSheet(props: CertificateSheetProps) {
  const { code, studentName, courseTitle, academicHours, issuedAt, verifyUrl, revokedAt } = props;

  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    // Import dinámico: la librería solo se descarga en esta vista.
    let cancelled = false;
    import('qrcode')
      .then((QRCode) =>
        QRCode.toDataURL(verifyUrl, { margin: 1, width: 256, errorCorrectionLevel: 'M' }),
      )
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        // Sin QR el certificado sigue siendo verificable por su código.
      });
    return () => {
      cancelled = true;
    };
  }, [verifyUrl]);

  const issued = new Date(issuedAt).toLocaleDateString('es-PE', {
    timeZone: 'America/Lima',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <article className="mx-auto w-full max-w-5xl print:max-w-none">
      <div
        className={`${sans.className} relative aspect-[1491/1055] w-full overflow-hidden bg-white text-[#14235c] shadow-xl [container-type:inline-size] print:aspect-auto print:h-[209.5mm] print:w-[297mm] print:shadow-none`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/certificado-plantilla.jpg"
          alt=""
          className="absolute inset-0 h-full w-full select-none"
          draggable={false}
        />

        {/* Nombre del participante, sobre la línea dorada */}
        <p
          className={`${script.className} absolute inset-x-[17%] top-[33.6%] flex h-[8%] items-end justify-center whitespace-nowrap leading-none`}
          style={{ fontSize: fit(4.2, studentName, 30) }}
        >
          {studentName}
        </p>

        {/* Nombre del curso */}
        <h2
          className="absolute left-[19%] right-[19.5%] top-[47.1%] flex h-[8.8%] items-center justify-center text-center font-extrabold uppercase leading-[1.05]"
          style={{ fontSize: fit(2.75, courseTitle, 70) }}
        >
          {courseTitle}
        </h2>

        <p className="absolute left-[19.5%] right-[18.5%] top-[57.6%] text-center text-[1.45cqi] font-medium leading-[1.4]">
          Desarrollado por KORE GROUP SAC – <strong className="font-bold">KORE TRAINING &amp; CONSULTING</strong>
          {academicHours > 0 && <>, con una duración de {academicHours} horas académicas</>}, demostrando el
          dominio de los conceptos, herramientas y su aplicación en la mejora de procesos y la
          eficiencia organizacional.
        </p>

        <p className="absolute left-[60.8%] top-[70.8%] text-[1.55cqi] font-medium">Trujillo, {issued}</p>

        {/* Verificación */}
        <p className="absolute left-[18.5%] top-[95.6%] text-[0.85cqi] font-medium text-[#14235c]/80">
          Código de verificación: <span className="font-bold tracking-wider">{code}</span> · {verifyUrl}
        </p>
        {qr && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qr}
            alt={`Código QR para verificar el certificado ${code}`}
            className="absolute left-[86.6%] top-[82.5%] w-[5.6%]"
          />
        )}

        {revokedAt && (
          <p className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-lg border-[0.4cqi] border-red-600 bg-white/85 px-[2cqi] py-[0.8cqi] text-[4cqi] font-extrabold uppercase tracking-wide text-red-600">
            Anulado
          </p>
        )}
      </div>

      <p className="no-print mt-4 text-center text-[10px] leading-relaxed text-navy-600">
        Este documento acredita la participación del titular en un programa de formación de KORE
        Group. No constituye un grado ni un título con reconocimiento oficial.
      </p>
    </article>
  );
}
