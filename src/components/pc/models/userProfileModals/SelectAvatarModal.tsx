'use client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
// import Image from "next/image";
import { useState } from 'react';

interface SelectAvatarModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (avatarUrl: string) => void;
}

const SelectAvatarModal = ({ open, onOpenChange, onSelect }: SelectAvatarModalProps) => {
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);

  const avatarList = [
    'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp',
    'https://storage.bizyair.cn/web/YDP6ZVq41yj9HCn4oQklNps7gkYXmYtF.webp',
    'https://storage.bizyair.cn/web/am4o3LW21fiCtkHBn6sVcJQCabyXPRpP.webp',
    'https://storage.bizyair.cn/web/SoEIUUVIlRI4jmS0oJGksF2oYWTXiFRH.webp',
    'https://storage.bizyair.cn/web/neWI6jKICQYZmhGjrr4EEQ3ayyP9mTZr.webp',
    'https://storage.bizyair.cn/web/5YPQStbsKrGqkZzwGvkHXzGhy2XX5bcb.webp',
    'https://storage.bizyair.cn/web/yXPbljOblCjqRTWgbcHIhV6Qmtbo3Q3M.webp',
    'https://storage.bizyair.cn/web/6GjafFtlRKO0Tb7j4pQFSUHBsRinI8Fl.webp',
    'https://storage.bizyair.cn/web/qcVtbtFeBtk1bejEQ2lik4uUfvF6grKK.webp',
    'https://storage.bizyair.cn/web/BRuIn69IDL74l0K5qqi4HA3GEqLSS209.webp',
    'https://storage.bizyair.cn/web/NXywfJUeDimurtmtVmVM8PrkuFwyafoN.webp',
    'https://storage.bizyair.cn/web/8JHxWscVaxw3at3uzhKqb2HR6V1O2YGr.webp',
    'https://storage.bizyair.cn/web/McHuaZdFjCoqUf57m4j5XVanuDDRJTo1.webp',
  ];

  const handleSelect = (avatarUrl: string) => {
    setSelectedAvatar(avatarUrl);
    onSelect(avatarUrl);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[580px] bg-[#1E1E2F] p-6 rounded-lg">
        <DialogHeader>
          <DialogTitle className="text-white text-lg mb-4">选择头像</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-4 gap-4">
          {avatarList.map((avatarUrl, index) => (
            <div
              key={index}
              className={`relative w-24 h-24 rounded-full overflow-hidden cursor-pointer transition-all ${
                selectedAvatar === avatarUrl ? 'ring-2 ring-violet-500' : ''
              }`}
              onClick={() => handleSelect(avatarUrl)}
            >
              <img src={avatarUrl} alt={`Avatar ${index + 1}`} className="object-cover" />
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SelectAvatarModal;
