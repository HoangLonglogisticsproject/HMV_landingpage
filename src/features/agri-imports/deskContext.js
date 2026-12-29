import { createContext, useContext } from 'react';

/** The open page's copy and `openWith(action)`, given by ImportDesk to the buttons and lists inside it. */
export const DeskContext = createContext(null);
export const useImportDesk = () => useContext(DeskContext);
