// Перехід на сторінку сайту за подією `navigate` від агента (інструмент navigate_to).
// Адресу будує агент за фіксованим списком сторінок; тут лише вхід для приватних сторінок:
// анонімний користувач спершу потрапляє на вхід, а після нього — куди хотів.
import { userAuthenticationService } from "../../../SystemUtils/UserAuthenticationService/UserAuthenticationService.js";

export const openSitePage = (navigate, { url, requiresLogin }) => {
    if (requiresLogin && !userAuthenticationService.getCurrentUser()) {
        navigate("/login", { state: { from: { pathname: url } } });
    } else {
        navigate(url);
    }
};
