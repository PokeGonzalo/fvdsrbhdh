
import "./footer.css";

function Footer() {
    return (
        <footer className="footer-realmind">
            <div className="footer-content">
                <div className="footer-brand">
                    <h2>RealMind</h2>
                    <p>Aprendé, jugá y desafiá tu mente.</p>
                </div>

                <div className="footer-social">
                    <h3>Conectá con nosotros</h3>

                    <a
                        href="https://www.instagram.com/realmindoficial123/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Instagram
                    </a>

                    <a
                        href="https://x.com/RealMind_123"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        X (Twitter)
                    </a>

                    <a
                        href="https://mail.google.com/mail/?view=cm&fs=1&to=realmindoficial123@gmail.com"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Gmail
                    </a>
                </div>
            </div>

            <div className="footer-bottom">
                <p>© {new Date().getFullYear()} RealMind. Todos los derechos reservados.</p>
            </div>
        </footer>
    );
}

export default Footer;
