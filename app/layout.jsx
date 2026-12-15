import './style.css'
import './lobby.css'
import './result.css'
import './title.css'
import './story.css'
export const metadata = {title:'The Hollow Shift — Greywater Mill'}
export default function Layout({children}) {
  // Translation extensions can add classes to <html> before hydration.
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>
}
