
<?php

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require_once __DIR__ . '/../../vendor/autoload.php';

class EmailService
{
    private array $configuration;

    public function __construct()
    {
        $chemin = __DIR__ . '/../../config/email.php';

        if (!file_exists($chemin)) {
            throw new RuntimeException(
                "Fichier de configuration email introuvable : " . $chemin
            );
        }

        $this->configuration = require $chemin;

        error_log("CONFIG EMAIL : " . realpath($chemin));
        error_log(
            "EXPEDITEUR : " .
            ($this->configuration['from_email'] ?? 'ABSENT')
        );
    }

    public function envoyerInvitation(
        string $destinataire,
        string $jeton
    ): void {

        $mail = new PHPMailer(true);

        try {
            $mail->isSMTP();

            $mail->Host = $this->configuration['host'];
            $mail->SMTPAuth = true;
            $mail->Username = $this->configuration['username'];
            $mail->Password = $this->configuration['password'];
            $mail->SMTPSecure = $this->configuration['encryption'];
            $mail->Port = $this->configuration['port'];

            $mail->CharSet = 'UTF-8';

            // Ne jamais journaliser les identifiants SMTP ni les échanges complets en production.
            $mail->SMTPDebug = 0;

            $mail->setFrom(
                $this->configuration['from_email'],
                $this->configuration['from_name']
            );

            $mail->addAddress($destinataire);

            $lienActivation = rtrim(
                $this->configuration['activation_url'],
                '?'
            ) . '?token=' . urlencode($jeton);

            $mail->isHTML(true);

            $mail->Subject =
                'Invitation à rejoindre notre établissement';

            $mail->Body = '
                <h2>Bienvenue !</h2>
                <p>Un compte a été créé pour vous.</p>
                <p>
                    Veuillez cliquer sur le lien suivant
                    pour activer votre compte :
                </p>
                <p>
                    <a href="' . htmlspecialchars(
                        $lienActivation,
                        ENT_QUOTES,
                        'UTF-8'
                    ) . '">
                        Activer mon compte
                    </a>
                </p>
                <p>Ce lien est valable pendant 48 heures.</p>
            ';

            $mail->AltBody =
                "Un compte a été créé pour vous.\n\n" .
                "Activez votre compte ici : " .
                $lienActivation . "\n\n" .
                "Ce lien est valable pendant 48 heures.";

            $mail->send();

            error_log(
                "EMAIL ACCEPTE PAR SMTP. Destinataire : " .
                $destinataire
            );

            error_log(
                "SMTP DEBUG : " . $mail->getSMTPInstance()->getLastReply()
            );

        } catch (Exception $e) {

            error_log("PHPMailer : " . $mail->ErrorInfo);
            error_log("ERREUR ENVOI : " . $e->getMessage());

            throw new RuntimeException(
                "Erreur SMTP : " . $mail->ErrorInfo,
                0,
                $e
            );
        }
    }
}
