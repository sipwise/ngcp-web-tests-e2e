/// <reference types="cypress" />

import {
    apiLoginAsSuperuser,
    apiCreateCustomer,
    apiCreateDomain,
    apiCreateSubscriber,
    apiRemoveDomainBy,
    apiRemoveCustomerBy,
    apiRemoveSubscriberBy,
    getRandomNum
} from '../../../support/e2e'

let iscloudpbx = null
let issppro = null
const ngcpConfig = Cypress.config('ngcpConfig')

const domain = {
    domain: 'domainFaxSettings',
    reseller_id: 1
}

const subscriber = {
    username: 'subscriberFaxSet',
    webusername: 'subscriberFaxSet',
    email: 'subscriberFaxSet@test.com',
    external_id: 'subscriberFaxSet',
    password: 'sub' + getRandomNum() + 'pass',
    webpassword: 'sub' + getRandomNum() + 'pass',
    domain: domain.domain,
    customer_id: 0,
    subscriber_id: 0,
    primary_number: {
        sn: 11,
        ac: 22,
        cc: 9990
    },
}

const pbx_subscriber_pilot = {
    username: 'pbxsubpilotFaxsettings',
    webusername: 'pbxsubpilotFaxsettings',
    email: 'pbxsubpilotFaxsettings@test.com',
    external_id: 'pbxsubpilotFaxsettings',
    password: 'sub' + getRandomNum() + 'pass',
    webpassword: 'sub' + getRandomNum() + 'pass',
    administrative: true,
    domain: domain.domain,
    customer_id: 0,
    subscriber_id: 0,
    is_pbx_pilot: true,
    primary_number: {
        sn: 77,
        ac: 53,
        cc: 4234
    },
}

const customer = {
    billing_profile_definition: 'id',
    billing_profile_id: 1,
    external_id: 'customerFaxSet',
    contact_id: 1,
    status: 'active',
    type: 'sipaccount'
}

const pbxcustomer = {
    billing_profile_definition: 'id',
    billing_profile_id: 1,
    external_id: 'pbxCustomerFaxsettings',
    contact_id: 1,
    status: 'active',
    type: 'pbxaccount'
}

const loginInfo = {
    username: `${subscriber.webusername}@${subscriber.domain}`,
    password: `${subscriber.webpassword}`
}

const pbxloginInfo = {
    username: `${pbx_subscriber_pilot.webusername}@${pbx_subscriber_pilot.domain}`,
    password: `${pbx_subscriber_pilot.webpassword}`
}

context('Fax settings page tests', () => {
    before(() => {
        Cypress.log({ displayName: 'API URL', message: ngcpConfig.apiHost })
        apiLoginAsSuperuser().then(authHeader => {
            cy.request({
                method: 'GET',
                url: `${ngcpConfig.apiHost}/api/platforminfo`,
                ...authHeader
            }).then(({ body }) => {
                if (body.type === 'sppro') {
                    issppro = true
                    Cypress.log({ displayName: 'INIT', message: 'Preparing environment...'})
                    apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                    apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                    apiRemoveDomainBy({ domain: domain.domain, authHeader })
                    apiCreateDomain({ data: domain, authHeader })
                    apiCreateCustomer({ data: customer, authHeader }).then(({ id }) => {
                        subscriber.customer_id = id
                    })
                } else {
                    issppro = false
                    cy.log('Not a SPPRO instance, skipping all tests...')
                    return
                }
                if (body.cloudpbx) {
                    iscloudpbx = true
                    apiRemoveSubscriberBy({ username: pbx_subscriber_pilot.username, authHeader })
                    apiRemoveCustomerBy({ external_id: pbxcustomer.external_id, authHeader })
                    apiCreateCustomer({ data: pbxcustomer, authHeader }).then(({ id }) => {
                        pbx_subscriber_pilot.customer_id = id
                    })
                    cy.log('Finished data creation, start running tests...')
                } else {
                    iscloudpbx = false
                    cy.log('Not a CloudPBX enabled instance, skipping "Mail2Fax" tests...')
                    cy.log('Finished data creation, start running tests...')
                    return
                }
            })
        })
    })

    after(() => {
        if (iscloudpbx) {
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pbx_subscriber_pilot.username, authHeader })
                apiRemoveCustomerBy({ external_id: pbxcustomer.external_id, authHeader })
            })
        }
        if (issppro) {
            Cypress.log({ displayName: 'END', message: 'Starting cleanup...' })
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveDomainBy({ domain: domain.domain, authHeader })
            })
            cy.log('Cleanup complete!')
        } else {
            cy.log('Not a SPPRO instance, skipping cleanup...')
        }
    })

    it('Try to enable fax to mail', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber, delete Subscriber if exists
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data:  subscriber, authHeader })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/api/faxserversettings/*' }).as('getFaxSettingsPage')
        cy.get('a[href="#/user/fax-settings"]').should('be.visible')
        cy.get('a[href="#/user/fax-settings"]').click()
        cy.wait('@getFaxSettingsPage')

        cy.get('div[data-cy="faxtomail-enable"][aria-disabled="true"]').should('not.exist')
        cy.get('div[data-cy="faxtomail-enable"] input').click({ force: true })
        cy.get('button[data-cy="appsicon-more"]').should('be.visible')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })

    it('Try to disable and enable T38 and ECM', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber, delete Subscriber if exists
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data:  subscriber, authHeader })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/api/faxserversettings/*' }).as('getFaxSettingsPage')
        cy.get('a[href="#/user/fax-settings"]').should('be.visible')
        cy.get('a[href="#/user/fax-settings"]').click()
        cy.wait('@getFaxSettingsPage')

        cy.get('div[data-cy="faxtomail-t38"][aria-disabled="true"]').should('not.exist')
        cy.get('div[data-cy="faxtomail-t38"] input').click({ force: true })
        cy.get('div[data-cy="faxtomail-t38"][aria-disabled="true"]').should('not.exist')
        cy.get('div[data-cy="faxtomail-t38"][aria-checked="false"]').should('be.visible')

        cy.get('div[data-cy="faxtomail-ecm"] input').click({ force: true })
        cy.get('div[data-cy="faxtomail-ecm"][aria-disabled="true"]').should('not.exist')
        cy.get('div[data-cy="faxtomail-ecm"][aria-checked="false"]').should('be.visible')

        cy.get('div[data-cy="faxtomail-t38"] input').click({ force: true })
        cy.get('div[data-cy="faxtomail-t38"][aria-disabled="true"]').should('not.exist')
        cy.get('div[data-cy="faxtomail-t38"][aria-checked="true"]').should('be.visible')

        cy.get('div[data-cy="faxtomail-ecm"] input').click({ force: true })
        cy.get('div[data-cy="faxtomail-ecm"][aria-disabled="true"]').should('not.exist')
        cy.get('div[data-cy="faxtomail-ecm"][aria-checked="true"]').should('be.visible')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })

    it('Try to create a destination with invalid values', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber, delete Subscriber if exists
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data:  subscriber, authHeader })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/api/faxserversettings/*' }).as('getFaxSettingsPage')
        cy.get('a[href="#/user/fax-settings"]').should('be.visible')
        cy.get('a[href="#/user/fax-settings"]').click()
        cy.wait('@getFaxSettingsPage')

        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')
        cy.get('button[data-cy="destination-add"]').click()
        cy.get('input[data-cy="destination-email"]').type('invalidemail')
        cy.get('div[role="alert"]').contains('Input a valid email address').should('be.visible')
        cy.get('button[data-cy="destinaton-creation-confirm"][aria-disabled="true"]').should('be.visible')
        cy.get('button[data-cy="destinaton-cancel-creation"]').click()

        cy.get('input[data-cy="destination-email"]').should('not.exist')
        cy.get('button[data-cy="destinaton-creation-confirm"]').should('not.exist')
        cy.get('button[data-cy="destinaton-cancel-creation"]').should('not.exist')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })

    it('Try to create a destination', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber, delete Subscriber if exists
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data:  subscriber, authHeader })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/api/faxserversettings/*' }).as('getFaxSettingsPage')
        cy.get('a[href="#/user/fax-settings"]').should('be.visible')
        cy.get('a[href="#/user/fax-settings"]').click()
        cy.wait('@getFaxSettingsPage')

        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')
        cy.get('button[data-cy="destination-add"]').click()
        cy.get('input[data-cy="destination-email"]').type('test@mail.com')
        cy.get('[data-cy="destinaton-filetype"]').click()
        cy.get('div[role="listbox"]').contains('PS').click()
        cy.get('button[data-cy="destinaton-creation-confirm"]').click()
        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')

        cy.get('div[data-cy="csc-list-item-title"]').contains('<test@mail.com> as PS').should('be.visible')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })

    it('Try to edit a destination', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber, delete Subscriber if exists
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data:  subscriber, authHeader })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/api/faxserversettings/*' }).as('getFaxSettingsPage')
        cy.get('a[href="#/user/fax-settings"]').should('be.visible')
        cy.get('a[href="#/user/fax-settings"]').click()
        cy.wait('@getFaxSettingsPage')

        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')
        cy.get('button[data-cy="destination-add"]').click()
        cy.get('input[data-cy="destination-email"]').type('test@mail.com')
        cy.get('[data-cy="destinaton-filetype"]').click()
        cy.get('div[role="listbox"]').contains('PS').click()
        cy.get('button[data-cy="destinaton-creation-confirm"]').click()
        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')

        cy.get('div[data-cy="csc-list-item-title"]').contains('<test@mail.com> as PS').should('be.visible')
        cy.get('i[data-cy="destination-icon-deliver-incoming"]').contains('call_received').should('be.visible')
        cy.get('i[data-cy="destination-icon-deliver-outgoing"]').contains('call_made').should('be.visible')

        cy.get('div[data-cy="csc-list-item-title"]').click()
        cy.get('div[data-cy="destinaton-deliver-incoming"]').click()
        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')
        cy.get('div[data-cy="csc-list-item-title"]').click()
        cy.get('i[data-cy="destination-icon-deliver-incoming"]').should('have.value', '')
        cy.wait(1000)
        cy.get('div[data-cy="csc-list-item-title"]').click()
        cy.get('div[data-cy="destinaton-deliver-outgoing"]').click()
        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')
        cy.get('div[data-cy="csc-list-item-title"]').click()
        cy.get('i[data-cy="destination-icon-deliver-outgoing"]').should('have.value', '')
        cy.wait(1000)
        cy.get('div[data-cy="csc-list-item-title"]').click()
        cy.get('div[data-cy="destinaton-deliver-incoming"]').click()
        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')
        cy.wait(1000)
        cy.get('div[data-cy="destinaton-deliver-outgoing"]').click()
        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')
        cy.get('div[data-cy="csc-list-item-title"]').click()
        cy.get('i[data-cy="destination-icon-deliver-incoming"]').contains('call_received').should('be.visible')
        cy.get('i[data-cy="destination-icon-deliver-outgoing"]').contains('call_made').should('be.visible')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })

    it('Try to delete a destination', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber, delete Subscriber if exists
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data:  subscriber, authHeader })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/api/faxserversettings/*' }).as('getFaxSettingsPage')
        cy.get('a[href="#/user/fax-settings"]').should('be.visible')
        cy.get('a[href="#/user/fax-settings"]').click()
        cy.wait('@getFaxSettingsPage')

        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')
        cy.get('button[data-cy="destination-add"]').click()
        cy.get('input[data-cy="destination-email"]').type('test@mail.com')
        cy.get('[data-cy="destinaton-filetype"]').click()
        cy.get('div[role="listbox"]').contains('PS').click()
        cy.get('button[data-cy="destinaton-creation-confirm"]').click()
        cy.get('button[data-cy="destination-add"][disabled="disabled"]').should('not.exist')

        cy.get('div[data-cy="csc-list-item-title"]').contains('<test@mail.com> as PS').should('be.visible')
        cy.get('div[class="csc-list-item-head-menu"]').click()
        cy.get('div[data-cy="destination-delete"]').click()

        cy.get('button[data-cy="csc-dialog-delete"]').click()
        cy.get('div[data-cy="csc-list-item-title"]').should('not.exist')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })
})
