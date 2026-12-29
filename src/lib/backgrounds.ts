export type Gradient = { id: string; name: string; css: string; lightCss: string };

export const GRADIENTS: Gradient[] = [
  {
    id: 'noche',
    name: 'Noche violeta',
    css: 'radial-gradient(120% 80% at 10% 0%, #3a2466 0%, transparent 55%), radial-gradient(90% 70% at 100% 20%, #24183B 0%, transparent 60%), linear-gradient(180deg, #1d1530 0%, #171321 60%)',
    lightCss: 'radial-gradient(120% 80% at 10% 0%, #ddd0ff 0%, transparent 55%), linear-gradient(180deg, #f3edff 0%, #f8f6ff 70%)',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    css: 'radial-gradient(90% 70% at 0% 0%, #8055D9 0%, transparent 55%), radial-gradient(80% 60% at 100% 30%, #2a6f8f 0%, transparent 60%), linear-gradient(180deg, #24183B 0%, #171321 70%)',
    lightCss: 'radial-gradient(90% 70% at 0% 0%, #cdb8ff 0%, transparent 55%), radial-gradient(80% 60% at 100% 30%, #bfe7f2 0%, transparent 60%), linear-gradient(180deg, #f6f2ff 0%, #ffffff 70%)',
  },
  {
    id: 'atardecer',
    name: 'Atardecer',
    css: 'radial-gradient(100% 70% at 100% 0%, #c0537a 0%, transparent 55%), radial-gradient(80% 60% at 0% 10%, #8055D9 0%, transparent 55%), linear-gradient(180deg, #2a1838 0%, #171321 70%)',
    lightCss: 'radial-gradient(100% 70% at 100% 0%, #ffc9d9 0%, transparent 55%), radial-gradient(80% 60% at 0% 10%, #dccbff 0%, transparent 55%), linear-gradient(180deg, #fff5f8 0%, #ffffff 70%)',
  },
  {
    id: 'oceano',
    name: 'Océano',
    css: 'radial-gradient(100% 70% at 0% 0%, #1f3f86 0%, transparent 55%), radial-gradient(80% 60% at 100% 20%, #5b3cb0 0%, transparent 55%), linear-gradient(180deg, #161a33 0%, #131224 70%)',
    lightCss: 'radial-gradient(100% 70% at 0% 0%, #c6d6ff 0%, transparent 55%), linear-gradient(180deg, #f1f5ff 0%, #ffffff 70%)',
  },
  {
    id: 'lavanda',
    name: 'Lavanda',
    css: 'radial-gradient(110% 70% at 50% 0%, #6a4fa3 0%, transparent 60%), linear-gradient(180deg, #2b2240 0%, #1a1626 70%)',
    lightCss: 'radial-gradient(110% 70% at 50% 0%, #E8DFFF 0%, transparent 70%), linear-gradient(180deg, #faf7ff 0%, #ffffff 70%)',
  },
  {
    id: 'negro',
    name: 'Negro suave',
    css: 'linear-gradient(180deg, #171321 0%, #120f1a 100%)',
    lightCss: 'linear-gradient(180deg, #fbfaff 0%, #ffffff 100%)',
  },
];
