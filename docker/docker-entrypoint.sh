#!/bin/sh
set -e

cd /var/www/html

# Creer .env depuis .env.example si absent
if [ ! -f .env ] && [ -f .env.example ]; then
    cp .env.example .env
fi

# Generer APP_KEY si non defini
if [ -z "$APP_KEY" ] && ! grep -q '^APP_KEY=base64:' .env 2>/dev/null; then
    php artisan key:generate --force
fi

# Attendre que MySQL soit pret
echo "[Co-Epargne Backend] Attente de la base de donnees MySQL ($DB_HOST:$DB_PORT)..."
php -r '
$host = getenv("DB_HOST") ?: "db";
$port = getenv("DB_PORT") ?: "3306";
$db   = getenv("DB_DATABASE") ?: "cooperative_epargne_pwd";
$user = getenv("DB_USERNAME") ?: "root";
$pass = getenv("DB_PASSWORD") ?: "";
for ($i = 0; $i < 40; $i++) {
    try {
        new PDO("mysql:host=$host;port=$port;dbname=$db", $user, $pass);
        echo "[Co-Epargne Backend] MySQL est pret.\n";
        exit(0);
    } catch (Throwable $e) {
        sleep(2);
    }
}
fwrite(STDERR, "[Co-Epargne Backend] Impossible de se connecter a MySQL.\n");
exit(1);
'

# Executer les migrations
echo "[Co-Epargne Backend] Execution des migrations..."
php artisan migrate --force

# Executer le Seeder uniquement si la table users est vide
USERS_COUNT=$(php -r '
require "vendor/autoload.php";
$app = require_once "bootstrap/app.php";
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
echo App\Models\User::count();
')

if [ "$USERS_COUNT" = "0" ]; then
    echo "[Co-Epargne Backend] Base vide detectee : insertion des donnees de demonstration..."
    php artisan db:seed --force
fi

echo "[Co-Epargne Backend] Demarrage de Laravel API sur 0.0.0.0:8000..."
exec php artisan serve --host=0.0.0.0 --port=8000
