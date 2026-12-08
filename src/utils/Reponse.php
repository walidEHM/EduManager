<?php
function repondreSucces($donnees, int $code = 200): void
{
    http_response_code($code);
    header("Content-Type: application/json; charset=utf-8");
    echo json_encode(["success" => true, "data" => $donnees], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
function repondreErreur(string $message, int $code = 400, array $erreurs = []): void
{
    http_response_code($code);
    header("Content-Type: application/json; charset=utf-8");
    echo json_encode(["success" => false, "message" => $message, "errors" => $erreurs], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
