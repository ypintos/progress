// ============================================================
// pdfParse.js — extrae texto de un PDF de InBody con pdf.js
// y busca los valores clave con patrones flexibles (ES/EN).
// Si no encuentra algo, simplemente lo deja vacío para que
// el usuario lo complete a mano.
// ============================================================

async function extractPdfText(file) {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    fullText += content.items.map(it => it.str).join(' ') + '\n';
  }
  return fullText;
}

function findNumberNear(text, patterns) {
  for (const pat of patterns) {
    const re = new RegExp(pat + '\\s*[:\\-]?\\s*([0-9]+[.,]?[0-9]*)', 'i');
    const m = text.match(re);
    if (m) {
      const val = parseFloat(m[1].replace(',', '.'));
      if (!isNaN(val)) return val;
    }
  }
  return null;
}

async function parseInbodyPdf(file) {
  let text = '';
  try {
    text = await extractPdfText(file);
  } catch (err) {
    console.error('Error leyendo PDF', err);
    return { error: 'No se pudo leer el PDF (puede ser una imagen escaneada). Cargalo igual y anotá los datos a mano.', raw: null };
  }

  const result = {
    peso: findNumberNear(text, ['Peso\\s*Corporal','Weight','Peso\\b']),
    grasaPorc: findNumberNear(text, ['PBF','Porcentaje de Grasa Corporal','% de Grasa','Grasa Corporal\\s*%','Body Fat\\s*%','Percent Body Fat']),
    masaMuscular: findNumberNear(text, ['Masa Muscular Esquel[eé]tica','Skeletal Muscle Mass','SMM','Masa Muscular']),
    aguaCorporal: findNumberNear(text, ['Agua Corporal Total','Total Body Water','TBW']),
    masaGrasa: findNumberNear(text, ['Masa de Grasa Corporal','Body Fat Mass']),
    imc: findNumberNear(text, ['IMC','BMI']),
  };

  const foundAny = Object.values(result).some(v => v !== null);
  if (!foundAny) {
    return { error: 'No pude identificar valores automáticamente en este PDF. Revisá y completá los datos manualmente.', raw: text.slice(0, 4000) };
  }
  return { ...result, raw: text.slice(0, 4000) };
}

window.PdfParse = { parseInbodyPdf };
