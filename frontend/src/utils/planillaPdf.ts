import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { TIPOS_REGIMEN } from '../api/types'
import type { Sector, TurnoComida } from '../api/types'
import { REGIMEN, REGIMEN_CORTO, SECTOR_LABEL, TURNO_LABEL } from '../ui/estados'
import type { PlanillaSector } from './planilla'
import { textoAlertas, textoPisos } from './planilla'

// Genera la planilla de prescripción de regímenes en PDF (A4 apaisado), una hoja por sector.
// Replica la planilla en papel: encabezado con piso/sector, fecha y lista del día; una fila por cama
// y una columna por régimen con una X en el que corresponde; después, las preferencias (lo que no come
// o no puede comer) y las observaciones del nutricionista para cocina y camareros.

interface Opciones {
  fecha: Date
  lista: number
  turno?: TurnoComida // comida para la que se envió la planilla (se imprime en el encabezado)
  // Quién envió cada sector y a qué hora (registros): "Enviada a cocina a las 11:32 por Laura Pérez (Mat. MP-1)"
  firmas?: Partial<Record<Sector, string>>
}

export function generarPlanillasPdf(planillas: PlanillaSector[], opciones: Opciones): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  planillas.forEach((planilla, i) => {
    if (i > 0) doc.addPage()
    dibujarPlanilla(doc, planilla, opciones)
  })
  return doc
}

export function descargarPlanillasPdf(planillas: PlanillaSector[], opciones: Opciones, nombre?: string): void {
  const { fecha, turno } = opciones
  const dia = isoDe(fecha)
  const sufijo = turno ? `-${turno.toLowerCase()}` : ''
  const porDefecto =
    planillas.length === 1
      ? `planilla-${planillas[0].sector.toLowerCase()}-${dia}${sufijo}.pdf`
      : `planillas-cocina-${dia}${sufijo}.pdf`
  generarPlanillasPdf(planillas, opciones).save(nombre ?? porDefecto)
}

// Muestra el PDF en una pestaña que ya se abrió (hay que abrirla en el click: si se abre después de
// esperar al servidor, el navegador la bloquea como ventana emergente)
export function mostrarPlanillasPdf(planillas: PlanillaSector[], opciones: Opciones, ventana: Window): void {
  const url = URL.createObjectURL(generarPlanillasPdf(planillas, opciones).output('blob'))
  ventana.location.href = url
}

// Nombre del archivo en los registros: día, comida y lista. Ej: "planilla_2026-12-03_almuerzo_lista-7.pdf"
export function nombreRegistro(fecha: Date, turno: TurnoComida, lista: number): string {
  return `planilla_${isoDe(fecha)}_${turno.toLowerCase()}_lista-${lista}.pdf`
}

function isoDe(fecha: Date): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
}

function dibujarPlanilla(doc: jsPDF, planilla: PlanillaSector, { fecha, lista, turno, firmas }: Opciones) {
  const ancho = doc.internal.pageSize.getWidth()
  const margen = 10

  // ---------- Encabezado ----------
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('PLANILLA PRESCRIPCIÓN REGÍMENES ALIMENTARIOS', margen, 15)
  doc.setFontSize(15)
  doc.text(`${textoPisos(planilla.pisos)} - ${SECTOR_LABEL[planilla.sector].toUpperCase()}`, margen, 23)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  const comida = turno ? `${TURNO_LABEL[turno].toUpperCase()}  ·  ` : ''
  doc.text(`${comida}Lista del día N.º ${lista}  ·  Internados: ${planilla.internados}`, margen, 29)

  // Recuadro de fecha (DÍA / MES / AÑO) arriba a la derecha, como en papel
  const celdas = [
    ['DÍA', String(fecha.getDate()).padStart(2, '0')],
    ['MES', String(fecha.getMonth() + 1).padStart(2, '0')],
    ['AÑO', String(fecha.getFullYear())],
  ]
  const anchoCelda = 16
  let x = ancho - margen - anchoCelda * celdas.length
  for (const [titulo, valor] of celdas) {
    doc.rect(x, 10, anchoCelda, 6)
    doc.rect(x, 16, anchoCelda, 8)
    doc.setFontSize(7)
    doc.text(titulo, x + anchoCelda / 2, 14, { align: 'center' })
    doc.setFontSize(11)
    doc.text(valor, x + anchoCelda / 2, 21.5, { align: 'center' })
    x += anchoCelda
  }

  // Lista del día destacada debajo de la fecha
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text(`LISTA N.º ${lista}`, ancho - margen, 29, { align: 'right' })
  doc.setFont('helvetica', 'normal')

  // ---------- Tabla ----------
  const head = [
    ['CAMA', 'APELLIDO Y NOMBRE', ...TIPOS_REGIMEN.map((r) => REGIMEN_CORTO[r]), 'PREFERENCIAS', 'OBSERVACIONES'],
  ]

  const body = planilla.filas.map((f) => {
    let nombre =
      f.pacienteNombre ?? (f.estado === 'MANTENIMIENTO' || f.estado === 'BLOQUEADA' ? `(${f.estado.toLowerCase()})` : '')
    if (f.pacienteId && !f.tipoRegimen) nombre += '\nSIN RÉGIMEN INDICADO'
    const marcas = TIPOS_REGIMEN.map((r) => (f.tipoRegimen === r ? 'X' : ''))
    return [f.camaNumero, nombre, ...marcas, textoAlertas(f.alertas), f.observacion ?? '']
  })

  const totales = [
    '',
    'TOTAL',
    ...TIPOS_REGIMEN.map((r) => (planilla.totales[r] ? String(planilla.totales[r]) : '')),
    '',
    planilla.sinRegimen ? `${planilla.sinRegimen} sin régimen indicado` : '',
  ]

  const primeraRegimen = 2
  const ultimaRegimen = primeraRegimen + TIPOS_REGIMEN.length - 1
  const columnaPreferencias = ultimaRegimen + 1
  const columnaObs = ultimaRegimen + 2

  autoTable(doc, {
    startY: 34,
    margin: { left: margen, right: margen },
    head,
    body,
    foot: [totales],
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 1.4, lineColor: [60, 60, 60], lineWidth: 0.2, textColor: [20, 20, 20] },
    headStyles: { fillColor: [235, 235, 235], textColor: [20, 20, 20], fontStyle: 'bold', halign: 'center', fontSize: 7 },
    footStyles: { fillColor: [235, 235, 235], textColor: [20, 20, 20], fontStyle: 'bold', halign: 'center' },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 52 },
      ...Object.fromEntries(
        TIPOS_REGIMEN.map((_, i) => [primeraRegimen + i, { cellWidth: 10, halign: 'center', fontStyle: 'bold', fontSize: 10 }]),
      ),
      [columnaPreferencias]: { cellWidth: 62, fontSize: 7.5 },
      [columnaObs]: { fontSize: 8, fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section !== 'body') return
      const fila = planilla.filas[data.row.index]
      // Camas vacías en gris
      if (!fila.pacienteId) data.cell.styles.textColor = [150, 150, 150]
      // Alergias y falta de régimen en rojo, para que se vean de lejos
      const texto = String(data.cell.raw ?? '')
      if ((data.column.index === columnaPreferencias && texto.includes('ALERGIA')) ||
          (data.column.index === 1 && texto.includes('SIN RÉGIMEN'))) {
        data.cell.styles.textColor = [185, 28, 28]
        data.cell.styles.fontStyle = 'bold'
      }
    },
  })

  // ---------- Referencias de las abreviaturas ----------
  const alto = doc.internal.pageSize.getHeight()
  const referencias = TIPOS_REGIMEN.map((r) => `${REGIMEN_CORTO[r]} = ${REGIMEN[r].label}`).join('   ')
  doc.setFontSize(7)
  doc.setTextColor(90, 90, 90)
  doc.text(referencias, margen, alto - 8, { maxWidth: ancho - 2 * margen })
  const firma = firmas?.[planilla.sector]
  if (firma) {
    doc.setFontSize(8)
    doc.setTextColor(20, 20, 20)
    doc.text(firma, margen, alto - 13)
  }
  doc.setTextColor(20, 20, 20)
}
