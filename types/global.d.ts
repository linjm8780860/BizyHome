declare module '/src/components/ui/*' {
  const content: any;
  export default content;
}

declare module 'jsencrypt' {
  interface JSEncryptOptions {
    default_key_size?: string;
    default_public_exponent?: string;
    log?: boolean;
  }

  class JSEncrypt {
    constructor(options?: JSEncryptOptions);
    setPublicKey(pubkey: string): void;
    setPrivateKey(privkey: string): void;
    getPublicKey(): string;
    getPrivateKey(): string;
    encrypt(plaintext: string): string | false;
    decrypt(ciphertext: string): string | false;
  }

  export = JSEncrypt;
}
