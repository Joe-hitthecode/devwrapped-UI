let pipelinePromise;

function loadWhisper() {
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      const { env, pipeline } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
      env.allowLocalModels = false;
      env.backends.onnx.wasm.numThreads = 1;
      return pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
        device: 'wasm',
        dtype: 'q8',
        revision: '5ba193d28a5ee3cb91de94d6a04fa6f115fb9655',
      });
    })().catch((error) => {
      pipelinePromise = undefined;
      throw error;
    });
  }
  return pipelinePromise;
}

self.onmessage = async ({ data }) => {
  try {
    const transcriber = await loadWhisper();
    if (data.type === 'prepare') {
      self.postMessage({ type: 'ready', id: data.id });
      return;
    }

    const result = await transcriber(data.audio, { max_new_tokens: 96 });
    self.postMessage({ type: 'transcript', id: data.id, text: result.text });
  } catch {
    self.postMessage({ type: 'error', id: data.id });
  }
};
