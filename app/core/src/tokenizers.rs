//! Native Rust tokenizer implementations; WASM is only the transport boundary.
use serde::Serialize;
use wasm_bindgen::prelude::*;
#[derive(Serialize, Debug, PartialEq, Eq)]
pub struct Piece {
    pub text: String,
    pub tokens: usize,
}
#[derive(Serialize, Debug)]
pub struct Tokenized {
    pub count: usize,
    pub pieces: Vec<Piece>,
    pub ids: Vec<u32>,
}
const MAX_PENDING_TOKENS: usize = 16;

// Inverse of the standard GPT-2 byte-to-unicode table used by ByteLevel BPE.
const BYTE_LEVEL_TABLE: [Option<u8>; 324] = {
    let mut table = [None; 324];
    let mut next = 256usize;
    let mut b = 0usize;
    while b < 256 {
        if matches!(b, 33..=126 | 161..=172 | 174..=255) {
            table[b] = Some(b as u8);
        } else {
            table[next] = Some(b as u8);
            next += 1;
        }
        b += 1;
    }
    table
};

fn byte_level_bytes(token: &str) -> Option<Vec<u8>> {
    let mut bytes = Vec::with_capacity(token.len());
    for c in token.chars() {
        let byte = BYTE_LEVEL_TABLE.get(c as usize).copied().flatten()?;
        bytes.push(byte);
    }
    Some(bytes)
}

fn group_bytes(
    ids: &[u32],
    mut token_bytes: impl FnMut(u32) -> Result<Vec<u8>, String>,
) -> Result<Vec<Piece>, String> {
    let mut pieces = Vec::new();
    let mut pending_len = 0usize;
    let mut buf = Vec::new();
    for &id in ids {
        buf.extend_from_slice(&token_bytes(id)?);
        pending_len += 1;
        match std::str::from_utf8(&buf) {
            Ok(text) => {
                pieces.push(Piece {
                    text: text.to_owned(),
                    tokens: pending_len,
                });
                buf.clear();
                pending_len = 0;
            }
            Err(err) if err.error_len().is_some() || pending_len >= MAX_PENDING_TOKENS => {
                pieces.push(Piece {
                    text: String::from_utf8_lossy(&buf).into_owned(),
                    tokens: pending_len,
                });
                buf.clear();
                pending_len = 0;
            }
            Err(_) => {}
        }
    }
    if pending_len > 0 {
        pieces.push(Piece {
            text: String::from_utf8_lossy(&buf).into_owned(),
            tokens: pending_len,
        });
    }
    Ok(pieces)
}
#[wasm_bindgen]
pub struct TextTokenizer {
    engine: Engine,
}
enum Engine {
    OpenAI(tiktoken_rs::CoreBPE),
    Qwen(Box<tokenizers::Tokenizer>),
}
impl TextTokenizer {
    pub fn openai() -> Result<Self, String> {
        Ok(Self {
            engine: Engine::OpenAI(tiktoken_rs::o200k_base().map_err(|e| e.to_string())?),
        })
    }
    pub fn qwen(json: &str) -> Result<Self, String> {
        if json.len() > crate::MAX_JSON_BYTES {
            return Err("Tokenizer asset JSON exceeds size limit".into());
        }
        tokenizers::utils::parallelism::set_parallelism(false);
        let mut tokenizer =
            tokenizers::Tokenizer::from_bytes(json.as_bytes()).map_err(|e| e.to_string())?;
        tokenizer.with_truncation(None).map_err(|e| e.to_string())?;
        tokenizer.with_padding(None);
        Ok(Self {
            engine: Engine::Qwen(Box::new(tokenizer)),
        })
    }
    pub fn tokenize(&self, text: &str) -> Result<Tokenized, String> {
        if text.len() > crate::MAX_INPUT_BYTES {
            return Err("Text is too long for the teaching experiment".into());
        }
        match &self.engine {
            Engine::OpenAI(t) => {
                let ids = t.encode_ordinary(text);
                let pieces =
                    group_bytes(&ids, |id| t.decode_bytes(&[id]).map_err(|e| e.to_string()))?;
                Ok(Tokenized {
                    count: ids.len(),
                    pieces,
                    ids,
                })
            }
            Engine::Qwen(t) => {
                let ids = t
                    .encode(text, false)
                    .map_err(|e| e.to_string())?
                    .get_ids()
                    .to_vec();
                let added = t.get_added_tokens_decoder();
                let pieces = group_bytes(&ids, |id| {
                    if let Some(tok) = added.get(&id) {
                        return Ok(tok.content.as_bytes().to_vec());
                    }
                    let tok = t
                        .id_to_token(id)
                        .ok_or_else(|| format!("Unknown token id: {id}"))?;
                    Ok(byte_level_bytes(&tok).unwrap_or_else(|| tok.into_bytes()))
                })?;
                Ok(Tokenized {
                    count: ids.len(),
                    pieces,
                    ids,
                })
            }
        }
    }
}
#[wasm_bindgen]
impl TextTokenizer {
    #[wasm_bindgen(js_name=openai)]
    pub fn openai_js() -> Result<TextTokenizer, JsValue> {
        Self::openai().map_err(|e| JsValue::from_str(&e))
    }
    #[wasm_bindgen(js_name=qwen)]
    pub fn qwen_js(json: &str) -> Result<TextTokenizer, JsValue> {
        Self::qwen(json).map_err(|e| JsValue::from_str(&e))
    }
    #[wasm_bindgen(js_name=tokenizeJson)]
    pub fn tokenize_json(&self, text: &str) -> Result<String, JsValue> {
        self.tokenize(text)
            .map(|r| serde_json::to_string(&r).unwrap())
            .map_err(|e| JsValue::from_str(&e))
    }
}
