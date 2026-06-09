// import { clientFetch } from './clientFetch';
import Cookies from 'js-cookie';
const supplement = [
  'clip_name',
  'clip_name1',
  'clip_name2',
  'clip_name3',
  'clip_name4',
  'ckpt_name',
  'lora_name',
  'name',
  'lora',
  'lora_01',
  'lora_02',
  'lora_03',
  'lora_04',
  'lora_1_name',
  'lora_2_name',
  'lora_3_name',
  'lora_4_name',
  'lora_5_name',
  'lora_6_name',
  'lora_7_name',
  'lora_8_name',
  'lora_9_name',
  'lora_10_name',
  'lora_11_name',
  'lora_12_name',
  'model_name',
  'control_net_name',
  'ipadapter_file',
  'unet_name',
  'vae_name',
  'model',
  'model_name',
  'instantid_file',
  'pulid_file',
  'style_model_name',
  'yolo_model',
  'face_model',
  'bbox_model_name',
  'sam_model_name',
  'model_path',
  'upscale_model',
  'supir_model',
  'sdxl_model',
  'upscale_model_1',
  'upscale_model_2',
  'upscale_model_3',
  'sam_model',
  'sam2_model',
  'grounding_dino_model',
];
export const possibleWidgetNames = async (): Promise<string[]> => {
  let url =
    'https://storage.bizyair.cn/config/comfyagent_node_config.json?t=' +
    Math.floor(Date.now() / 60000);
  if (Cookies.get('config_url')) {
    url = Cookies.get('config_url') + '?t=' + Math.floor(Date.now() / 60000);
  }
  const resJson = await fetch(url);
  const res = await resJson.json();
  if (res && res.weight_load_nodes) {
    const w = res.weight_load_nodes;
    const keys = Object.keys(w);
    const values = keys
      .map(e => w[e].inputs)
      .filter(e => e)
      .map(e => Object.keys(e));
    const valuesFlat = values.flat();
    const wholeVals: any = [...valuesFlat, ...supplement];
    wholeVals.original = () => {
      return w;
    };
    return wholeVals;
  } else {
    return [];
  }
};
