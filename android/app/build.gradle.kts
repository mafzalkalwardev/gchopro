plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystoreProps = java.util.Properties()
val keystorePropsFile = rootProject.file("keystore.properties")
if (keystorePropsFile.exists()) {
    keystorePropsFile.inputStream().use { keystoreProps.load(it) }
}

fun signingValue(envName: String, propName: String): String? {
    val fromEnv = System.getenv(envName)
    if (!fromEnv.isNullOrBlank()) return fromEnv
    val fromFile = keystoreProps.getProperty(propName)
    return if (fromFile.isNullOrBlank()) null else fromFile
}

val keystorePath = signingValue("GCHOPRO_KEYSTORE", "storeFile")
val keystorePassword = signingValue("GCHOPRO_KEYSTORE_PASSWORD", "storePassword")
val releaseAlias = signingValue("GCHOPRO_KEY_ALIAS", "keyAlias")
val releasePassword = signingValue("GCHOPRO_KEY_PASSWORD", "keyPassword")

android {
    namespace = "com.gchopro.gateway"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.gchopro.gateway"
        minSdk = 26
        targetSdk = 34
        versionCode = 2
        versionName = "2.1.0"
    }

    signingConfigs {
        create("release") {
            if (!keystorePath.isNullOrBlank()) {
                storeFile = file(keystorePath)
                storePassword = keystorePassword
                keyAlias = releaseAlias
                keyPassword = releasePassword
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            if (!keystorePath.isNullOrBlank()) {
                signingConfig = signingConfigs.getByName("release")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.security:security-crypto:1.1.0-alpha06")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    testImplementation("junit:junit:4.13.2")
}
