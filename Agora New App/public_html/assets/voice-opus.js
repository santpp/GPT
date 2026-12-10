/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */

const MAX_BYTES = 512000;
const encoderUrl = new URL("./vendor/opus-recorder/encoder-8.0.5.min.js", import.meta.url);

export async function prepareVoice(blob) {
  const header = new Uint8Array(await blob.slice(0, 4096).arrayBuffer());
  const marker = new TextDecoder("latin1").decode(header).indexOf("OpusHead");
  if (blob.size <= MAX_BYTES && marker >= 0 && header[marker + 9] === 1
      && header[0] === 79 && header[1] === 103 && header[2] === 103 && header[3] === 83) return blob;

  const decoder = new OfflineAudioContext(1, 1, 48000);
  const decoded = await decoder.decodeAudioData(await blob.arrayBuffer());
  if (!decoded.length || decoded.duration > 65) throw new Error("Duración de audio inválida");
  const mono = new Float32Array(decoded.length);
  for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
    const samples = decoded.getChannelData(channel);
    for (let i = 0; i < mono.length; i++) mono[i] += samples[i] / decoded.numberOfChannels;
  }

  const worker = new Worker(encoderUrl);
  try {
    return await new Promise((resolve, reject) => {
      const pages = [];
      const timeout = setTimeout(() => reject(new Error("El codificador no respondió")), 12000);
      const finish = (error, output) => {
        clearTimeout(timeout);
        if (error) reject(error);
        else resolve(output);
      };
      worker.onerror = () => finish(new Error("No se pudo iniciar el codificador Opus"));
      worker.onmessage = ({ data }) => {
        if (data.message === "ready") {
          worker.postMessage({ command: "getHeaderPages" });
          worker.postMessage({ command: "encode", buffers: [mono] }, [mono.buffer]);
          worker.postMessage({ command: "done" });
        } else if (data.message === "page") {
          pages.push(data.page);
        } else if (data.message === "done") {
          const output = new Blob(pages, { type: "audio/ogg" });
          const valid = pages.length > 2 && output.size <= MAX_BYTES;
          finish(valid ? null : new Error("El audio convertido no es válido"), output);
        }
      };
      worker.postMessage({ command: "init", originalSampleRate: decoded.sampleRate, encoderSampleRate: 48000,
        numberOfChannels: 1, encoderApplication: 2048, encoderBitRate: 32000 });
    });
  } finally {
    worker.terminate();
  }
}
