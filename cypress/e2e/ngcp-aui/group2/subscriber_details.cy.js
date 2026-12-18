/// <reference types="cypress" />

import {
    apiCreateCustomer,
    apiCreateDomain,
    apiCreateLocationMapping,
    apiCreateSubscriber,
    apiLoginAsSuperuser,
    apiRemoveCustomerBy,
    apiRemoveDomainBy,
    apiRemoveLocationMappingBy,
    apiRemoveSubscriberBy,
    getRandomNum,
    deleteDownloadsFolder,
    deleteItemOnListPageBy,
    searchInDataTable,
    apiCreateSubscriberPhonebook,
    apiRemoveSubscriberPhonebookBy,
    apiEditSubscriberSpeeddial
} from '../../../support/e2e'

let issppro = null
const downloadsFolder = Cypress.config('downloadsFolder')
const fixturesFolder = Cypress.config('fixturesFolder')
const ngcpConfig = Cypress.config('ngcpConfig')
const path = require('path')

const locationmapping = {
    external_id: 'locationCypressId',
    mode: 'add',
    location: 'location' + getRandomNum(),
    to_username: 'user' + getRandomNum(),
    caller_pattern: 'caller' + getRandomNum(),
    callee_pattern: 'callee' + getRandomNum(),
    subscriber_id: 0,
    enabled: true
}

const domain = {
    reseller_id: 1,
    domain: 'domainSubscriberDetailsCypress'
}

const customer = {
    billing_profile_definition: 'id',
    billing_profile_id: 1,
    external_id: `customerCypress`,
    contact_id: 1,
    status: 'active',
    type: 'sipaccount'
}

const subscriber = {
    subscriber_id: 0,
    username: 'subscriberDetailsCypressAui',
    email: 'subscriberDetailsCypressAui@test.com',
    external_id: 'subid' + getRandomNum(),
    password: 'suB#' + getRandomNum() + '#PaSs#',
    domain: domain.domain,
    customer_id: 0,
    primary_number: {
        sn: 11,
        ac: 22,
        cc: 9071
    },
}

const speeddial = {
    speeddials: [
        {
            slot:"*0",
            destination:"SubscriberDetailsSpeeddial"
        },
        {
            slot:"*1",
            destination:"SecondSubscriberDetailsSpeeddial"
        }
    ]
}

const subscriberPhonebook = {
    number: "testnumber",
    subscriber_id: 0,
    name: "SubscriberDetailsPhonebook"
}

context('Subscriber Details tests', () => {
    before(() => {
        Cypress.log({ displayName: 'API URL', message: ngcpConfig.apiHost })
        apiLoginAsSuperuser().then(authHeader => {
            Cypress.log({ displayName: 'INIT', message: 'Preparing environment...'})
            cy.log('Preparing environment...')
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            apiRemoveDomainBy({ domain: domain.domain, authHeader })
            cy.log('Finished data cleanup')
            cy.request({
                method: 'GET',
                url: `${ngcpConfig.apiHost}/api/platforminfo`,
                ...authHeader
            }).then(({ body }) => {
                if (body.type === 'sppro') {
                    issppro = true
                } else {
                    issppro = false
                    cy.log('Not a SPPRO instance, skipping "Fax Settings" and "Phonebook" tests...')
                }
            })
            apiCreateDomain({ data: domain, authHeader }).then(({ id }) => domain.id = id )
            apiCreateCustomer({ data: customer, authHeader }).then(({ id }) => {
                subscriber.customer_id = id
            })
            cy.log('Finished data creation, start running tests...')
        })
    })

    after(() => {
        Cypress.log({ displayName: 'END', message: 'Starting cleanup...' })
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveLocationMappingBy({ external_id: locationmapping.external_id, authHeader })
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            apiRemoveDomainBy({ domain: domain.domain, authHeader })
        })
        cy.log('Cleanup complete!')
    })

    context('Voicemail settings', () => {
        it('Change Voicemail settings', () => {
            // Setup: Create Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.intercept({ method: 'GET', pathname: '**/api/voicemailsettings/*' }).as('getVoicemailSettings')
            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Voicemail Settings').click()

            cy.wait('@getVoicemailSettings').then(voicemailSettings => {
                cy.get('input[data-cy="subscriber-pin"][value="' + voicemailSettings?.response?.body?.pin + '"]').should('be.visible')
            })
            cy.get('input[data-cy="subscriber-pin"]').type('abc')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('[data-cy="subscriber-pin"] div[role="alert"]').should('be.visible')
            cy.get('input[data-cy="subscriber-pin"]').clear()
            cy.get('input[data-cy="subscriber-pin"]').type('1234')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('label[data-cy="subscriber-email"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('div[role="alert"][class^="bg-negative"]').should('not.exist')
            cy.get('label[data-cy="subscriber-email"]').type('invalid')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('[data-cy="subscriber-email"] div[role="alert"]').should('be.visible')
            cy.get('label[data-cy="subscriber-email"]').clear()
            cy.get('label[data-cy="subscriber-email"]').type('test.mail@test.com')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('label[data-cy="subscriber-sms-number"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('div[role="alert"][class^="bg-negative"]').should('not.exist')
            cy.get('label[data-cy="subscriber-sms-number"]').type('invalid')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('[data-cy="subscriber-sms-number"] div[role="alert"]').should('be.visible')
            cy.get('label[data-cy="subscriber-sms-number"]').clear()
            cy.get('label[data-cy="subscriber-sms-number"]').type('112233')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[data-cy="subscriber-delete-after-delivery"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('div[role="alert"][class^="bg-negative"]').should('not.exist')
            cy.get('div[data-cy="subscriber-delete-after-delivery"]').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[data-cy="subscriber-attach-notification"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('div[role="alert"][class^="bg-negative"]').should('not.exist')
            cy.get('div[data-cy="subscriber-attach-notification"]').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Upload/Redownload greetings in Voicemail settings', () => {
            // Setup: Create Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()

            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Voicemail Settings').click()
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] input[type="file"]').selectFile(path.join(fixturesFolder, 'ring.wav'), { force: 'true' })
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="file-reset-button"]').click()
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="file-select-button"]').should('be.visible')
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] input[type="file"]').selectFile(path.join(fixturesFolder, 'ring.wav'), { force: 'true' })
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="file-upload-button"]').click()
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="player-play-button"]').click()
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="player-pause-button"]').should('be.visible')
            cy.wait(2000)
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="player-pause-button"]').click()
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="player-play-button"]').should('be.visible')
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="player-stop-button"]').click()
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="player-download-button"]').click()
            cy.url().then((pathname) => {
                const filename = path.join(downloadsFolder, 'voicemail_unavail_' + pathname.split('/')[6] + '.wav')
                cy.readFile(filename, 'binary', { timeout: 5000 }).should(buffer => expect(buffer.length).to.be.gt(8400))
            })
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="file-delete-button"]').click()
            cy.get('button[data-cy="btn-confirm"]').click()
            cy.get('div[data-cy="aui-sound-file-upload--unavail"] [data-cy="file-select-button"]').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
            deleteDownloadsFolder()
        })
    })

    context('Fax Features', () => {
        it('Check if invalid values are being rejected in Fax Features', function () {
            if (!issppro) {
                cy.log('Not a SPPRO instance, skipping fax features tests...')
                this.skip()
            }

            // Setup: Create Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')
            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()

            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Fax Features').click()
            cy.get('[data-cy="destination-add"]').click()
            cy.get('input[data-cy="destination-email"]').type('notavalidemail')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-negative')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Add/Delete Destination to Fax Features', function () {
            if (!issppro) {
                cy.log('Not a SPPRO instance, skipping fax features tests...')
                this.skip()
            }

            // Setup: Create Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')
            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Fax Features').click()
            cy.get('[data-cy="faxserversettings-enable"]').click()
            cy.get('[data-cy="faxserversettings-t38"]').click()
            cy.get('[data-cy="faxserversettings-ecm"]').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[data-cy="faxserversettings-t38"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('[data-cy="destination-add"]').click()
            cy.get('input[data-cy="destination-email"]').type('test.mail@invalid.com')
            cy.get('label[data-cy="destination-filetype"]').click()
            cy.get('div[role="listbox"]').contains('TIFF').click()
            cy.get('[data-cy="destination-deliver-incoming"]').click()
            cy.get('[data-cy="destination-deliver-outgoing"]').click()
            cy.get('[data-cy="destination-receive-reports"]').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[data-cy="faxserversettings-t38"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('[data-cy="destination-add"]').click()
            cy.get('input[data-cy="destination-email"]:last').type('test.mail2@invalid.com')
            cy.get('label[data-cy="destination-filetype"]:last').click()
            cy.get('div[role="listbox"]').contains('TIFF').click()
            cy.get('[data-cy="destination-deliver-incoming"]:last').click()
            cy.get('[data-cy="destination-deliver-outgoing"]:last').click()
            cy.get('[data-cy="destination-receive-reports"]:last').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[data-cy="faxserversettings-t38"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="destination-delete"]:last').click()
            cy.get('button[data-cy="destination-delete"]:last').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[data-cy="faxserversettings-t38"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Add/Delete Secret Key Renew Notify Email to Fax Features', function () {
            if (!issppro) {
                cy.log('Not a SPPRO instance, skipping fax features tests...')
                this.skip()
            }

            // Setup: Create Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')
            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Fax Features').click()
            cy.get('div[data-cy="mailtofax-enable"]').click()
            cy.get('input[data-cy="mailtofax-input-secret-key"]').type('testkey')
            cy.get('label[data-cy="mailtofax-secret-key-renew-interval"]').click()
            cy.get('div[role="listbox"]').contains('Monthly').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="secret-key-reniew-notify-add"]').click()
            cy.get('input[data-cy="secret-key-notify-email"]').type('test.mail@invalid.com')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="secret-key-reniew-notify-add"]').click()
            cy.get('input[data-cy="secret-key-notify-email"]:last').type('test.mail2@invalid.com')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="secret-key-reniew-notify-delete"]:last').click()
            cy.get('button[data-cy="secret-key-reniew-notify-delete"]').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Add/Delete ACL to Fax Features', function () {
            if (!issppro) {
                cy.log('Not a SPPRO instance, skipping fax features tests...')
                this.skip()
            }

            // Setup: Create Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')
            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Fax Features').click()
            cy.get('button[data-cy="acl-add"]').scrollIntoView()
            cy.get('button[data-cy="acl-add"]').click({ force: true })
            cy.get('label[data-cy="acl-from-email"]').type('test.mail@test.com')
            cy.get('input[data-cy="acl-received-from-ip"]').type('10.0.0.10')
            cy.get('input[data-cy="acl-destination"]').type('0123456789')
            cy.get('div[data-cy="acl-regex-enable"]').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="acl-add"]').scrollIntoView()
            cy.get('button[data-cy="acl-add"]').click({ force: true })
            cy.get('label[data-cy="acl-from-email"]:last').type('test.mail2@test.com')
            cy.get('input[data-cy="acl-received-from-ip"]:last').type('10.0.0.11')
            cy.get('input[data-cy="acl-destination"]:last').type('012345678')
            cy.get('div[data-cy="acl-regex-enable"]:last').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="acl-delete"]:last').click()
            cy.get('button[data-cy="acl-delete"]').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })
    })

    context('Location mappings', () => {
        it('Add Location Mapping', () => {
            // Setup: Create Subscriber, delete Location Mapping if exists
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveLocationMappingBy({ external_id: locationmapping.external_id, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')
            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.intercept({ method: 'GET', pathname: '**/api/subscriberlocationmappings/**' }).as('getSubscriberLocationMappingPage')
            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Location Mappings').click()

            cy.wait('@getSubscriberLocationMappingPage')
            cy.get('div[data-cy="aui-list-action--add"]').click()
            cy.get('input[data-cy="locationmapping-location"]').type('testlocation')
            cy.get('input[data-cy="locationmapping-caller_pattern"]').type('testcallerpattern')
            cy.get('input[data-cy="locationmapping-callee_pattern"]').type('testcalleepattern')
            cy.qSelect({ dataCy: 'locationmapping-mode', itemContains: 'Forward' })
            cy.get('input[data-cy="locationmapping-to_username"]').type('testusername')
            cy.get('input[data-cy="locationmapping-external_id"]').type(locationmapping.external_id)
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveLocationMappingBy({ external_id: locationmapping.external_id, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Edit Location Mapping', () => {
            // Setup: Create Subscriber and Location Mapping
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveLocationMappingBy({ external_id: locationmapping.external_id, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader }).then(({ id }) => {
                    apiCreateLocationMapping({ data: { ...locationmapping, subscriber_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')
            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.intercept({ method: 'GET', pathname: '**/api/subscriberlocationmappings/**' }).as('getSubscriberLocationMappingPage')
            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Location Mappings').click()

            cy.wait('@getSubscriberLocationMappingPage')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberLocationMappingsEdit"]').click()
            cy.get('label[data-cy="locationmapping-location"] i').contains('cancel')
            cy.get('input[data-cy="locationmapping-location"]').type('newtestlocation')
            cy.get('label[data-cy="locationmapping-caller_pattern"] i').contains('cancel')
            cy.get('input[data-cy="locationmapping-caller_pattern"]').type('newtestcallerpattern')
            cy.get('label[data-cy="locationmapping-callee_pattern"] i').contains('cancel')
            cy.get('input[data-cy="locationmapping-callee_pattern"]').type('newtestcalleepattern')
            cy.qSelect({ dataCy: 'locationmapping-mode', itemContains: 'Add' })
            cy.get('label[data-cy="locationmapping-to_username"] i').contains('cancel')
            cy.get('input[data-cy="locationmapping-to_username"]').type('newtestusername')
            cy.get('div[aria-label="Enabled"]').click()
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('button[data-cy="aui-close-button"][aria-disabled="true"]').should('not.exist')
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveLocationMappingBy({ external_id: locationmapping.external_id, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Delete Location Mapping', () => {
            // Setup: Create Subscriber and Location Mapping
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveLocationMappingBy({ external_id: locationmapping.external_id, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader }).then(({ id }) => {
                    apiCreateLocationMapping({ data: { ...locationmapping, subscriber_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')
            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.intercept({ method: 'GET', pathname: '**/api/subscriberlocationmappings/**' }).as('getSubscriberLocationMappingPage')
            cy.get('div[data-cy="aui-detail-page-menu"]').contains('Location Mappings').click()

            cy.wait('@getSubscriberLocationMappingPage')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--delete"]').click()
            cy.get('button[data-cy="btn-confirm"]').click()
            cy.contains('.q-table__bottom--nodata', 'No data available').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveLocationMappingBy({ external_id: locationmapping.external_id, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })
    })

    context('Phonebook', () => {
        it('Try to create phonebook entry with invalid values', function () {
            if (!issppro) {
                cy.log('Not a SPPRO instance, skipping phonebook tests...')
                this.skip()
            }

            // Setup: Create Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Phonebook').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('label[data-cy="phonebook-name"]').find('div[role="alert"]').contains('Input is required').should('be.visible')
            cy.get('label[data-cy="phonebook-number"]').find('div[role="alert"]').contains('Input is required').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Create a phonebook', function () {
            if (!issppro) {
                cy.log('Not a SPPRO instance, skipping phonebook tests...')
                this.skip()
            }

            // Setup: Create Subscriber, delete Phonebook if exists
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberPhonebookBy({ name: subscriberPhonebook.name, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Phonebook').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('input[data-cy="phonebook-name"]').type(subscriberPhonebook.name)
            cy.get('input[data-cy="phonebook-number"]').type(subscriberPhonebook.number)
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('td[data-cy="q-td--name"]').contains(subscriberPhonebook.name).should('be.visible')
            cy.get('td[data-cy="q-td--number"]').contains(subscriberPhonebook.number).should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberPhonebookBy({ name: subscriberPhonebook.name, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Edit a phonebook', function () {
            if (!issppro) {
                cy.log('Not a SPPRO instance, skipping phonebook tests...')
                this.skip()
            }

            // Setup: Create Subscriber and Phonebook
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberPhonebookBy({ name: subscriberPhonebook.name, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader }).then(({ id }) => {
                    apiCreateSubscriberPhonebook({ data: { ...subscriberPhonebook, subscriber_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Phonebook').click()
            searchInDataTable(subscriberPhonebook.name, 'Name')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetailsPhonebookEntryEdit"]').click()
            cy.get('input[data-cy="phonebook-number"]').clear().type('anothertestnumber')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('[data-cy="aui-close-button"]').click()
            cy.get('td[data-cy="q-td--number"]').contains('anothertestnumber').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberPhonebookBy({ name: subscriberPhonebook.name, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })

        it('Delete a phonebook', function () {
            if (!issppro) {
                cy.log('Not a SPPRO instance, skipping phonebook tests...')
                this.skip()
            }

            // Setup: Create Subscriber and Phonebook
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberPhonebookBy({ name: subscriberPhonebook.name, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader }).then(({ id }) => {
                    apiCreateSubscriberPhonebook({ data: { ...subscriberPhonebook, subscriber_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Phonebook').click()
            deleteItemOnListPageBy(subscriberPhonebook.name, 'Name')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberPhonebookBy({ name: subscriberPhonebook.name, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            })
        })
    })

    context('Speeddial', () => {
        it('Create multiple Speeddials', () => {
            // Setup: Create Customer and Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiCreateCustomer({ data: customer, authHeader }).then(({ id }) => {
                    apiCreateSubscriber({ data: { ...subscriber, customer_id: id }, authHeader })
                })
            })
            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Speed Dial').click()
            cy.get('button[data-cy="aui-speeddial-add-another"]').should('be.visible')
            cy.get('button[data-cy="aui-speeddial-add-another"]').click()
            cy.get('input[data-cy="aui-speeddial-destination"]').type(speeddial.speeddials[0].destination)
            cy.get('button[data-cy="aui-speeddial-add-another"]').click()
            cy.get('input[data-cy="aui-speeddial-destination"]:last').type(speeddial.speeddials[1].destination)
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('input[aria-label="Slot"][value=\"' + speeddial.speeddials[0].slot + '\"]').should('exist')
            cy.get('input[aria-label="Slot"][value=\"' + speeddial.speeddials[1].slot + '\"]').should('exist')
            cy.get('input[data-cy="aui-speeddial-destination"]:first').invoke('attr', 'value').should('contain', speeddial.speeddials[0].destination)
            cy.get('input[data-cy="aui-speeddial-destination"]:last').invoke('attr', 'value').should('contain', speeddial.speeddials[1].destination)

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            })
        })

        it('Edit and save Speeddials', () => {
            // Setup: Create Customer, Subsriber and Speeddial
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiCreateCustomer({ data: customer, authHeader }).then(({ id }) => {
                    apiCreateSubscriber({ data: { ...subscriber, customer_id: id }, authHeader }).then(({ id }) => {
                        apiEditSubscriberSpeeddial({ subid: id, data: speeddial, authHeader})
                    })
                })
            })
            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Speed Dial').click()
            cy.get('input[data-cy="aui-speeddial-destination"]:first').should('be.visible')
            cy.get('input[data-cy="aui-speeddial-destination"]:first').clear().type('testdestination')
            cy.get('input[data-cy="aui-speeddial-destination"]:last').clear().type('seconddestination')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('input[aria-label="Slot"][value=\"' + speeddial.speeddials[0].slot + '\"]').should('exist')
            cy.get('input[aria-label="Slot"][value=\"' + speeddial.speeddials[1].slot + '\"]').should('exist')
            cy.get('input[data-cy="aui-speeddial-destination"]:first').invoke('attr', 'value').should('contain', 'testdestination')
            cy.get('input[data-cy="aui-speeddial-destination"]:last').invoke('attr', 'value').should('contain', 'seconddestination')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            })
        })

        it('Edit and reset Speeddials', () => {
            // Setup: Create Customer, Subsriber and Speeddial
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiCreateCustomer({ data: customer, authHeader }).then(({ id }) => {
                    apiCreateSubscriber({ data: { ...subscriber, customer_id: id }, authHeader }).then(({ id }) => {
                        apiEditSubscriberSpeeddial({ subid: id, data: speeddial, authHeader})
                    })
                })
            })
            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Speed Dial').click()
            cy.get('input[data-cy="aui-speeddial-destination"]:first').should('be.visible')
            cy.get('input[data-cy="aui-speeddial-destination"]:first').clear().type('testdestination')
            cy.get('input[data-cy="aui-speeddial-destination"]:last').clear().type('seconddestination')
            cy.get('button[data-cy="aui-reset-button"]').click()
            cy.get('input[aria-label="Slot"][value=\"' + speeddial.speeddials[0].slot + '\"]').should('exist')
            cy.get('input[aria-label="Slot"][value=\"' + speeddial.speeddials[1].slot + '\"]').should('exist')
            cy.get('input[data-cy="aui-speeddial-destination"]:first').invoke('attr', 'value').should('contain', speeddial.speeddials[0].destination)
            cy.get('input[data-cy="aui-speeddial-destination"]:last').invoke('attr', 'value').should('contain', speeddial.speeddials[1].destination)

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            })
        })

        it('Delete Speeddial', () => {
            // Setup: Create Customer, Subsriber and Speeddial
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiCreateCustomer({ data: customer, authHeader }).then(({ id }) => {
                    apiCreateSubscriber({ data: { ...subscriber, customer_id: id }, authHeader }).then(({ id }) => {
                        apiEditSubscriberSpeeddial({ subid: id, data: speeddial, authHeader})
                    })
                })
            })
            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / subscriber')

            cy.locationShouldBe('#/subscriber')
            searchInDataTable(subscriber.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--subscriberDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Speed Dial').click()
            cy.get('button[data-cy="aui-speeddial-delete"]:first').should('be.visible')
            cy.get('button[data-cy="aui-speeddial-delete"]:first').click()
            cy.get('button[data-cy="aui-speeddial-delete"]:first').click()
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('input[aria-label="Slot"][value=\"' + speeddial.speeddials[0].slot + '\"]').should('not.exist')
            cy.get('input[aria-label="Slot"][value=\"' + speeddial.speeddials[1].slot + '\"]').should('not.exist')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            })
        })
    })
})
