import { createWorker } from 'tesseract.js'
import workerJS from 'tesseract.js/dist/worker.min.js?raw'
import coreJS from 'tesseract.js-core/tesseract-core-lstm.wasm.js?raw'
import englishData from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'
export async function readEnglish(photo) {
  const script = (content) => URL.createObjectURL(new Blob([content], { type: 'application/javascript' }))
  const workerPath = script(coreJS + ';' + workerJS)
  let worker
  try {
    // Tesseract appends a filename. Keep it in the fragment to fetch the bundled model unchanged.
    worker = await createWorker('eng', 1, {
      langPath: englishData + '#',
      workerPath,
      workerBlobURL: false,
      cacheMethod: 'none',
      errorHandler: (e) => console.warn(String(e)),
    })
    const result = await worker.recognize(photo)
    return result.data.text.trim().slice(0, 500)
  } finally {
    if (worker) await worker.terminate()
    URL.revokeObjectURL(workerPath)
  }
}
