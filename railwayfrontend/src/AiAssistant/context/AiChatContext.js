import { createContext, useContext } from 'react';

export const AiChatContext = createContext(null);

export const useAiChat = () => {
    const context = useContext(AiChatContext);
    if (!context) {
        throw new Error("useAiChat має використовуватись всередині AiChatProvider");
    }
    return context;
};
