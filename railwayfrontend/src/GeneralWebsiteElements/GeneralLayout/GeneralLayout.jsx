import { Outlet } from 'react-router-dom';
import Navbar from "../Navbar/Navbar.jsx";
import { AiChatProvider } from "../../AiAssistant/context/AiChatProvider.jsx";
import AiChatWidget from "../../AiAssistant/components/AiChatWidget.jsx";

function GeneralLayout()
{
    return (
        <AiChatProvider>
            <Navbar />
            <main className="main-content">
                <Outlet />
            </main>
            <AiChatWidget />
        </AiChatProvider>
    )
}
export default GeneralLayout;
