// Use the global lamejs loaded via index.html script tag to bypass strict mode ESM bundling issues
const lamejs = (window as any).lamejs;

/**
 * Converts a base64 PCM 16-bit mono 24000Hz string into an AudioBuffer.
 */
export function pcmToAudioBuffer(
  audioContext: AudioContext,
  base64Pcm: string,
  sampleRate = 24000
): AudioBuffer {
  const binaryString = window.atob(base64Pcm);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const int16Samples = new Int16Array(bytes.buffer);
  const audioBuffer = audioContext.createBuffer(1, int16Samples.length, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  
  // Map Int16 range (-32768 to 32767) to Float32 (-1.0 to 1.0)
  for (let i = 0; i < int16Samples.length; i++) {
    channelData[i] = int16Samples[i] / 32768.0;
  }
  return audioBuffer;
}

/**
 * Encodes an AudioBuffer into a WAV Blob.
 */
export function bufferToWav(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // Uncompressed LPCM
  const bitDepth = 16;
  
  let result;
  if (numOfChan === 1) {
    result = floatTo16BitPCM(buffer.getChannelData(0));
  } else {
    result = interleave(buffer.getChannelData(0), buffer.getChannelData(1));
  }
  
  const bufferLength = result.length * 2;
  const arrayBuffer = new ArrayBuffer(44 + bufferLength);
  const view = new DataView(arrayBuffer);
  
  /* RIFF identifier */
  writeString(view, 0, "RIFF");
  /* File size */
  view.setUint32(4, 36 + bufferLength, true);
  /* WAVE identifier */
  writeString(view, 8, "WAVE");
  /* Format chunk header */
  writeString(view, 12, "fmt ");
  /* Format chunk size */
  view.setUint32(16, 16, true);
  /* Audio format code */
  view.setUint16(20, format, true);
  /* Number of channels */
  view.setUint16(22, numOfChan, true);
  /* Sample rate */
  view.setUint32(24, sampleRate, true);
  /* Byte rate */
  view.setUint32(28, sampleRate * numOfChan * (bitDepth / 8), true);
  /* Block alignment */
  view.setUint16(32, numOfChan * (bitDepth / 8), true);
  /* Bits per sample */
  view.setUint16(34, bitDepth, true);
  /* Data chunk header */
  writeString(view, 36, "data");
  /* Audio data size */
  view.setUint32(40, bufferLength, true);
  
  // Write the PCM samples
  const offset = 44;
  for (let i = 0; i < result.length; i++) {
    view.setInt16(offset + (i * 2), result[i], true);
  }
  
  return new Blob([view], { type: "audio/wav" });
}

function floatTo16BitPCM(output: Float32Array): Int16Array {
  const result = new Int16Array(output.length);
  for (let i = 0; i < output.length; i++) {
    const s = Math.max(-1, Math.min(1, output[i]));
    result[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return result;
}

function interleave(inputL: Float32Array, inputR: Float32Array): Int16Array {
  const length = inputL.length + inputR.length;
  const result = new Int16Array(length);
  let index = 0;
  let inputIndex = 0;
  while (index < length) {
    const sL = Math.max(-1, Math.min(1, inputL[inputIndex]));
    result[index++] = sL < 0 ? sL * 0x8000 : sL * 0x7fff;
    const sR = Math.max(-1, Math.min(1, inputR[inputIndex]));
    result[index++] = sR < 0 ? sR * 0x8000 : sR * 0x7fff;
    inputIndex++;
  }
  return result;
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Encodes an AudioBuffer into an MP3 Blob using lamejs.
 */
export function bufferToMp3(buffer: AudioBuffer): Blob {
  if (!lamejs) {
    console.error("lamejs is not loaded yet.");
    throw new Error("LAME MP3 encoder is not loaded yet. Please wait a moment and try again.");
  }
  const channels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const kbps = 128; // standard high-quality MP3 encoding
  const mp3encoder = new lamejs.Mp3Encoder(channels, sampleRate, kbps);
  const mp3Data: Int8Array[] = [];

  const sampleBlockSize = 1152; // LAME standard block size

  if (channels === 1) {
    const floatSamples = buffer.getChannelData(0);
    const int16Samples = floatTo16BitPCM(floatSamples);

    for (let i = 0; i < int16Samples.length; i += sampleBlockSize) {
      const chunk = int16Samples.subarray(i, i + sampleBlockSize);
      const mp3buf = mp3encoder.encodeBuffer(chunk);
      if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
      }
    }
  } else {
    const floatL = buffer.getChannelData(0);
    const floatR = buffer.getChannelData(1);
    const int16L = floatTo16BitPCM(floatL);
    const int16R = floatTo16BitPCM(floatR);

    for (let i = 0; i < int16L.length; i += sampleBlockSize) {
      const chunkL = int16L.subarray(i, i + sampleBlockSize);
      const chunkR = int16R.subarray(i, i + sampleBlockSize);
      const mp3buf = mp3encoder.encodeBuffer(chunkL, chunkR);
      if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
      }
    }
  }

  const mp3buf = mp3encoder.flush();
  if (mp3buf.length > 0) {
    mp3Data.push(mp3buf);
  }

  return new Blob(mp3Data, { type: "audio/mp3" });
}

