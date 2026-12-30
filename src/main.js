import { mount } from "svelte";
import { Session } from "./application/session.svelte.js";
import { navigation } from "./browser/navigation.js";
import App from "./ui/App.svelte";
import "./ui/app.css";

mount(App, { target: document.getElementById("app"), props: { session: new Session(navigation) } });
