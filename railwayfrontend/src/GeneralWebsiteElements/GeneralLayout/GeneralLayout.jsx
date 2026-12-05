import { Outlet } from 'react-router-dom';
import Navbar from "../Navbar/Navbar.jsx";
import { AiChatProvider } from "../../AiAssistant/context/AiChatProvider.jsx";
import AiChatWidget from "../../AiAssistant/components/AiChatWidget.jsx";
import { AI_ASSISTANT_ENABLED } from "../../AiAssistant/aiAssistantConfig.js";

function GeneralLayout()
{
    // Провайдер лишається завжди: Navbar викликає useAiChat() і без нього впаде
    return (
        <AiChatProvider>
            <Navbar />
            <main className="main-content">
                <Outlet />
            </main>
            {AI_ASSISTANT_ENABLED && <AiChatWidget />}
        </AiChatProvider>
    )
}
export default GeneralLayout;
