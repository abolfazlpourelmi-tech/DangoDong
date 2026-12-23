import {useColorScheme} from 'react-native';
import {light,dark} from './palette';
export {light,dark};
export const F = {
  regular: 'Estedad_400Regular',
  medium: 'Estedad_500Medium',
  semi: 'Estedad_600SemiBold',
  bold: 'Estedad_700Bold',
  extra: 'Estedad_800ExtraBold',
  black: 'Estedad_900Black',
};


export const space={xs:4,sm:8,md:12,lg:16,xl:24};
export const radius={control:16,card:22};
export const type={caption:12,body:15,title:20,amount:28};
export function usePalette(){return useColorScheme()==='dark'?dark:light;}
