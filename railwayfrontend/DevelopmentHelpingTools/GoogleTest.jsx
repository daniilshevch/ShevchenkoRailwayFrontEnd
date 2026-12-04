import { SERVER_URL } from "../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

export function GoogleTest()
{
    const handleLoginWithGoogle = () =>
        window.location.href = `${SERVER_URL}/Client-API/login-with-google?returnUrl=${window.location.origin}`;
    return (
        <>
            <button onClick={handleLoginWithGoogle}>Sign in with google</button>
        </>
    )
}