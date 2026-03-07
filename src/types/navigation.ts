import type {NavigatorScreenParams} from '@react-navigation/native';

export type DrawerParamList = {
  MainMap: undefined;
  Account: undefined;
  PopularRoutes: undefined;
  Drafts: undefined;
};

export type RootStackParamList = {
  Gate: undefined;
  Description: undefined;
  Login: undefined;
  Main: NavigatorScreenParams<DrawerParamList> | undefined;
};
