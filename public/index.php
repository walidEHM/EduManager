<?php
header('Content-Type: application/json; charset=utf-8');
$originesAutorisees=['http://localhost:5173','http://127.0.0.1:5173'];
$origine=$_SERVER['HTTP_ORIGIN']??'';
if(in_array($origine,$originesAutorisees,true)){header('Access-Control-Allow-Origin: '.$origine);header('Access-Control-Allow-Credentials: true');header('Vary: Origin');}
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
if($_SERVER['REQUEST_METHOD']==='OPTIONS'){http_response_code(204);exit;}
$methode=$_SERVER['REQUEST_METHOD'];$uri=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH)?:'/';$base=rtrim(dirname($_SERVER['SCRIPT_NAME']),'/');
if($base!==''&&($uri===$base||str_starts_with($uri,$base.'/')))$uri=substr($uri,strlen($base));
$segments=array_values(array_filter(explode('/',trim($uri,'/')),static fn($v)=>$v!==''));$ressource=$segments[0]??'';$sous=$segments[1]??null;$id=$segments[1]??null;
function erreurRoute(string $message,int $code):void{http_response_code($code);echo json_encode(['success'=>false,'message'=>$message,'errors'=>[]],JSON_UNESCAPED_UNICODE);exit;}
$routes=[
 'connexion'=>['AuthController.php',['POST'],false], 'deconnexion'=>['DeconnexionController.php',['POST'],false], 'session'=>['SessionController.php',['GET'],false],
 'activation-compte'=>['ActivationCompteController.php',['POST'],false], 'moyennes'=>['MoyenneController.php',['POST'],false],
 'utilisateurs'=>['UtilisateurController.php',['GET','POST','PUT','PATCH','DELETE'],true], 'roles'=>['RoleController.php',['GET'],true],
 'annees-scolaires'=>['AnneeScolaireController.php',['GET','POST','PUT','DELETE'],true], 'classes'=>['ClasseController.php',['GET','POST','PUT','DELETE'],true],
 'series'=>['SerieController.php',['GET','POST','PUT','DELETE'],true], 'matieres'=>['MatiereController.php',['GET','POST','PUT','DELETE'],true],
 'types-evaluation'=>['TypeEvaluationController.php',['GET','POST','PUT','DELETE'],true], 'eleves'=>['EleveController.php',['GET','POST','PUT','DELETE'],true],
 'professeurs'=>['ProfesseurController.php',['GET','POST','PUT','DELETE'],true], 'periodes'=>['PeriodeController.php',['GET','POST','PUT','DELETE'],true],
 'affectations'=>['AffectationController.php',['GET','POST','DELETE'],true], 'coefficients'=>['CoefficientController.php',['GET','POST','PUT','DELETE'],true],
 'evaluations'=>['EvaluationController.php',['GET','POST','PUT','DELETE'],true], 'notes'=>['NoteController.php',['GET','POST','PUT','DELETE'],true],
 'validations'=>['ValidationController.php',['GET','POST'],false], 'inscriptions'=>['InscriptionController.php',['GET','POST','DELETE'],true],
 'parametres'=>['SettingsController.php',['GET','PUT'],false], 'parent'=>['ParentController.php',['GET'],false],
 'bulletins'=>['BulletinController.php',['GET'],false], 'tableau-de-bord'=>['DashboardController.php',['GET'],false],
 'statistiques'=>['StatistiquesController.php',['GET'],false], 'deliberations'=>['DeliberationController.php',['GET','POST'],false],
 'notifications'=>['NotificationController.php',['GET','PATCH'],true]
];
if($ressource==='parametres'&&$sous==='mot-de-passe') { if(count($segments)!==2)erreurRoute('URL invalide.',404); $_GET['action']='mot-de-passe'; $fichier=__DIR__.'/../src/controllers/SettingsController.php'; if($methode!=='POST'){header('Allow: POST');erreurRoute('Méthode HTTP non autorisée.',405);} require_once $fichier; exit; }
if($ressource==='parent'&&$sous==='enfants'){if(count($segments)!==2)erreurRoute('URL invalide.',404);$fichier=__DIR__.'/../src/controllers/ParentController.php';if($methode!=='GET')erreurRoute('Méthode HTTP non autorisée.',405);require_once $fichier;exit;}
if(!isset($routes[$ressource]))erreurRoute('Route introuvable.',404);
[$controleur,$methodes,$identifiant]=$routes[$ressource];
if(count($segments)>2)erreurRoute('URL invalide.',404);
if($id!==null&&!$identifiant)erreurRoute('Cette route ne nécessite pas d’identifiant.',400);
if($id!==null&&(!ctype_digit($id)||(int)$id<1))erreurRoute('Identifiant invalide.',400);
if(!in_array($methode,$methodes,true)){header('Allow: '.implode(', ',$methodes));erreurRoute('Méthode HTTP non autorisée.',405);}
if($id!==null)$_GET['id']=$id;
$fichier=__DIR__.'/../src/controllers/'.$controleur;if(!is_file($fichier)){error_log('Contrôleur absent : '.$fichier);erreurRoute('Contrôleur indisponible.',500);}require_once $fichier;
